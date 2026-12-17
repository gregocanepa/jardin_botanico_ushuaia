// Download model: the whole tour (build files + every audio + every image, both
// languages) is precached on the first visit. This is the total a visitor
// downloads at the entrance before walking into a garden without signal.
//
// Workbox manifest transform used in vite.config.js (injectManifest.manifestTransforms).
// It receives every precache entry with its size and makes `npm run build` FAIL
// when the total goes over the budget, listing the biggest files.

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
