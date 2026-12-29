import { ACCEPTED_EXTENSIONS } from '../config/fileFormat'

export function hasAcceptedExtension(
  fileName: string,
  extensions: readonly string[] = ACCEPTED_EXTENSIONS,
): boolean {
  const lowerName = fileName.toLowerCase()
  return extensions.some((extension) => lowerName.endsWith(extension))
}
