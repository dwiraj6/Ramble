// The extraction instruction, kept close to verbatim from the spec. The only
// dynamic part is the recording timestamp, which anchors relative-date
// resolution to when the memo was recorded — never to "now".

export function buildExtractionInstruction(recordedAtISO) {
  return `You are extracting actionable tasks from a transcribed voice memo. \
The memo was recorded at ${recordedAtISO}. Resolve every relative date or time \
expression ('tomorrow', 'next Monday', 'in two hours') relative to that \
recording time — never relative to the current time. A single memo often \
contains multiple distinct tasks layered into one another; split them into \
separate items rather than merging them. If a sentence is not actually an \
action item (e.g. just a thought or observation), leave it out. Return ONLY \
valid JSON matching this exact shape, no text before or after it:
{ "transcript": string,
  "tasks": [ { "title": string, "due_date": string|null (ISO 8601), \
"priority": "low" | "medium" | "high" } ] }
If no due date is stated or implied, use null for due_date.`
}

// For the two-call (split) fallback: a transcription-only instruction for the
// Omni pass, and the extraction instruction above operates on the text result.
export function buildTranscriptionInstruction() {
  return `Transcribe this audio recording verbatim into text. Return ONLY the \
transcript text, with no commentary, labels, or formatting.`
}

// The stricter retry instruction appended when the first response wasn't JSON.
export const STRICT_JSON_SUFFIX =
  '\n\nIMPORTANT: Your previous response could not be parsed. Return ONLY the ' +
  'JSON object described above. No preamble, no explanation, no markdown code ' +
  'fences — the first character of your response must be "{" and the last "}".'
