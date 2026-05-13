"""URL validation helpers."""

from __future__ import annotations

import ipaddress
import socket
from urllib.parse import urlparse

from app.core.exceptions import AppError


PRIVATE_HOSTS = {"localhost", "127.0.0.1", "::1"}


def validate_public_http_url(url: str) -> str:
    """Validate external URLs and guard against simple SSRF cases."""

    parsed = urlparse(url)
    if parsed.scheme not in {"http", "https"}:
        raise AppError(
            code="INVALID_URL",
            message="The provided URL must use http or https.",
            status_code=422,
            details={"url": url},
        )

    if not parsed.netloc:
        raise AppError(
            code="INVALID_URL",
            message="The provided URL is missing a host.",
            status_code=422,
            details={"url": url},
        )

    hostname = parsed.hostname or ""
    if hostname.lower() in PRIVATE_HOSTS:
        raise AppError(
            code="UNSAFE_URL",
            message="The provided URL targets a private or unsupported host.",
            status_code=422,
            details={"hostname": hostname},
        )

    try:
        infos = socket.getaddrinfo(hostname, None)
    except socket.gaierror as exc:
        raise AppError(
            code="INVALID_URL",
            message="The provided URL host could not be resolved.",
            status_code=422,
            details={"hostname": hostname},
        ) from exc

    for info in infos:
        address = info[4][0]
        try:
            parsed_ip = ipaddress.ip_address(address)
        except ValueError:
            continue
        if (
            parsed_ip.is_private
            or parsed_ip.is_loopback
            or parsed_ip.is_link_local
            or parsed_ip.is_reserved
            or parsed_ip.is_multicast
        ):
            raise AppError(
                code="UNSAFE_URL",
                message="The provided URL targets a private or unsupported host.",
                status_code=422,
                details={"hostname": hostname},
            )

    return url


def extract_domain(url: str) -> str:
    """Return the lower-cased source domain for a URL."""

    return (urlparse(url).hostname or "").lower()
