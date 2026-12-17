const MB = 1024 * 1024

export const formatMB = (bytes) => `${(bytes / MB).toFixed(2)} MB`

export function precacheTotalBudget(maxTotalMB) {
  return async (entries) => {
    const total = entries.reduce((sum, entry) => sum + entry.size, 0)

    if (total > maxTotalMB * MB) {
      const biggest = [...entries]
        .sort((a, b) => b.size - a.size)
        .slice(0, 5)
        .map((entry) => `  ${formatMB(entry.size).padStart(9)}  ${entry.url}`)
        .join('\n')
      throw new Error(
        `Precache total ${formatMB(total)} (${entries.length} files) exceeds MAX_PRECACHE_TOTAL_MB = ${maxTotalMB} MB.\n` +
          `Every visitor downloads all of it at the entrance. Biggest files:\n${biggest}\n` +
          'Re-export audio (mono, lower bitrate) / resize images before raising the budget.'
      )
    }

    return { manifest: entries, warnings: [] }
  }
}
