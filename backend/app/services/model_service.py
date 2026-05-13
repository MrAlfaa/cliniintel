"""Transformer model loading and inference."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

from app.core.config import Settings
from app.core.exceptions import AppError, ConfigurationError
from app.utils.text import normalize_text


class ModelService:
    """Load the fine-tuned transformer once and provide inference helpers."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.model_name = settings.model_dir_resolved.name
        self.model_path = settings.model_dir_resolved
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.tokenizer = None
        self.model = None
        self.id_to_label: dict[int, str] = {}
        self.label_to_id: dict[str, int] = {}
        self.max_input_length = 512
        self.loaded = False

    def load(self) -> None:
        """Load tokenizer and model from disk."""

        if not self.model_path.exists():
            raise ConfigurationError("The configured model directory does not exist.", {"path": str(self.model_path)})

        required_files = {"config.json", "tokenizer.json", "tokenizer_config.json", "model.safetensors"}
        missing = [name for name in required_files if not (self.model_path / name).exists()]
        if missing:
            raise ConfigurationError(
                "The configured model directory is missing required files.",
                {"path": str(self.model_path), "missing_files": missing},
            )

        self.tokenizer = AutoTokenizer.from_pretrained(self.model_path)
        self.model = AutoModelForSequenceClassification.from_pretrained(self.model_path)
        self.model.to(self.device)
        self.model.eval()

        config = self.model.config
        self.id_to_label = {int(key): value for key, value in config.id2label.items()}
        self.label_to_id = {key: int(value) for key, value in config.label2id.items()}
        self.max_input_length = min(getattr(config, "max_position_embeddings", 512), self.tokenizer.model_max_length)

        expected = {0: "misinformation", 1: "true"}
        if self.id_to_label != expected:
            raise ConfigurationError(
                "The saved model label mapping does not match the expected binary classifier mapping.",
                {"expected": expected, "actual": self.id_to_label},
            )

        self.loaded = True

    def ensure_loaded(self) -> None:
        if not self.loaded or self.model is None or self.tokenizer is None:
            raise ConfigurationError("Model service was used before loading completed.")

    def predict(self, text: str) -> dict[str, Any]:
        """Run deterministic inference for a single text string."""

        self.ensure_loaded()
        normalized = normalize_text(text, self.settings.max_input_characters)
        if not normalized:
            raise AppError(
                code="INVALID_TEXT",
                message="Text input is empty after normalization.",
                status_code=422,
                details={},
            )

        encoded = self.tokenizer(
            normalized,
            truncation=True,
            max_length=self.max_input_length,
            padding=False,
            return_tensors="pt",
        )
        encoded = {key: value.to(self.device) for key, value in encoded.items()}

        with torch.no_grad():
            outputs = self.model(**encoded)
            probabilities = torch.softmax(outputs.logits, dim=-1)[0]

        confidence, predicted_idx = torch.max(probabilities, dim=-1)
        predicted_class_id = int(predicted_idx.item())
        predicted_class_name = self.id_to_label[predicted_class_id]
        probs = {
            self.id_to_label[index]: round(float(probabilities[index].item()), 6)
            for index in range(probabilities.shape[0])
        }

        return {
            "model_name": self.model_name,
            "device": self.device,
            "predicted_class_id": predicted_class_id,
            "predicted_class_name": predicted_class_name,
            "confidence": round(float(confidence.item()), 6),
            "probabilities": probs,
        }

    def metadata(self) -> dict[str, Any]:
        """Return model metadata for diagnostics."""

        return {
            "model_name": self.model_name,
            "load_path": str(self.model_path),
            "device": self.device,
            "label_mapping": self.label_to_id,
            "id_to_label": self.id_to_label,
            "max_input_length": self.max_input_length,
            "loaded": self.loaded,
        }
