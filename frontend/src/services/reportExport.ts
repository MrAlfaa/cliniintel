import { jsPDF } from 'jspdf'
import type { ReportRow } from '../types/app'
import { slugify, verdictLabel } from '../utils/app'

export function reportFileStem(report: ReportRow) {
  return `clinicalintel-report-${slugify(report.id)}`
}

export function exportReportText(report: ReportRow) {
  return [
    'ClinicalIntel report',
    '',
    `Report ID: ${report.id}`,
    `Claim: ${report.claim}`,
    `Date: ${report.date}`,
    `Verdict: ${verdictLabel(report.verdict)}`,
    `Confidence: ${report.confidence}%`,
    report.sourceDomain ? `Source domain: ${report.sourceDomain}` : undefined,
    report.pageTitle ? `Page title: ${report.pageTitle}` : undefined,
    '',
    'Summary',
    report.summary ?? 'Only summary metadata is available for this report.',
    '',
    'Evidence counts',
    JSON.stringify(report.evidenceCounts ?? {}, null, 2),
    '',
    'Timing',
    JSON.stringify(report.timingMs ?? {}, null, 2),
    '',
    'Safety note',
    'This report is an informational credibility assessment only and does not provide medical advice or diagnosis.',
  ]
    .filter(Boolean)
    .join('\n')
}

export function downloadReportText(report: ReportRow) {
  const blob = new Blob([exportReportText(report)], { type: 'text/plain;charset=utf-8' })
  const objectUrl = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = `${reportFileStem(report)}.txt`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(objectUrl)
}

function addWrappedText(doc: jsPDF, text: string, x: number, y: number, maxWidth: number, lineHeight = 6) {
  const lines = doc.splitTextToSize(text, maxWidth)
  doc.text(lines, x, y)
  return y + lines.length * lineHeight
}

function ensurePageSpace(doc: jsPDF, y: number, needed = 28) {
  if (y + needed <= 276) {
    return y
  }

  doc.addPage()
  return 22
}

function addSection(doc: jsPDF, title: string, body: string, y: number) {
  const margin = 18
  const maxWidth = 174
  y = ensurePageSpace(doc, y, 34)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.setTextColor(13, 71, 65)
  doc.text(title.toUpperCase(), margin, y)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(68, 84, 99)
  return addWrappedText(doc, body, margin, y + 7, maxWidth, 5.5) + 7
}

export function downloadReportPdf(report: ReportRow) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const margin = 18
  const maxWidth = 174
  let y = 20

  doc.setFillColor(238, 247, 245)
  doc.roundedRect(12, 12, 186, 32, 4, 4, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.setTextColor(6, 56, 53)
  doc.text('ClinicalIntel Verification Report', margin, y)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(91, 111, 131)
  doc.text(`Generated from report ${report.id}`, margin, y + 8)

  y = 56
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(24, 32, 40)
  y = addWrappedText(doc, report.claim, margin, y, maxWidth, 6) + 7

  const facts = [
    `Date: ${report.date}`,
    `Verdict: ${verdictLabel(report.verdict)}`,
    `Confidence: ${report.confidence}%`,
    report.sourceDomain ? `Source domain: ${report.sourceDomain}` : undefined,
    report.pageTitle ? `Page title: ${report.pageTitle}` : undefined,
  ].filter(Boolean)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(68, 84, 99)
  facts.forEach((fact) => {
    doc.text(String(fact), margin, y)
    y += 6
  })
  y += 3

  y = addSection(doc, 'Summary', report.summary ?? 'Only summary metadata is available for this report.', y)
  y = addSection(doc, 'Evidence Counts', JSON.stringify(report.evidenceCounts ?? {}, null, 2), y)
  y = addSection(doc, 'Timing', JSON.stringify(report.timingMs ?? {}, null, 2), y)
  y = addSection(
    doc,
    'Safety Note',
    'This report is an informational credibility assessment only and does not provide medical advice or diagnosis.',
    y,
  )

  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(130, 145, 160)
    doc.text(`ClinicalIntel - Page ${page} of ${pageCount}`, margin, 288)
  }

  doc.save(`${reportFileStem(report)}.pdf`)
}
