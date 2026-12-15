/* Ячейку лаборатории можно унести в Jupyter или Colab: собираем .ipynb,
 * где vectors(), points() и bars() нарисованы через matplotlib. */

export const NOTEBOOK_HELPERS = `# Помощники для рисунков: на сайте их рисует сам учебник, здесь — matplotlib
import numpy as np
import matplotlib.pyplot as plt


def _plane(data, labels, title, arrows, lines=None):
    data = np.atleast_2d(np.asarray(data, dtype=float))
    fig, ax = plt.subplots(figsize=(5, 5))
    for i, (x, y) in enumerate(data):
        color = f"C{i % 10}"
        if arrows:
            ax.annotate("", xy=(x, y), xytext=(0, 0),
                        arrowprops=dict(arrowstyle="->", color=color, lw=2))
        else:
            ax.plot(x, y, "o", color=color)
        if labels is not None:
            ax.annotate(str(labels[i]), (x, y), color=color,
                        xytext=(4, 4), textcoords="offset points")
    if arrows:
        lo = np.minimum(data.min(axis=0), 0)
        hi = np.maximum(data.max(axis=0), 0)
        pad = (hi - lo).max() * 0.12 or 1
        ax.set_xlim(lo[0] - pad, hi[0] + pad)
        ax.set_ylim(lo[1] - pad, hi[1] + pad)
        ax.set_aspect("equal")
        ax.axhline(0, color="gray", lw=0.8)
        ax.axvline(0, color="gray", lw=0.8)
    for j, line in enumerate(lines or []):
        a, b = line[0], line[1]
        xs = np.array(ax.get_xlim())
        ax.plot(xs, a + b * xs, color=f"C{j + 1}", label=line[2] if len(line) > 2 else None)
    if lines and any(len(line) > 2 for line in lines):
        ax.legend()
    ax.grid(alpha=0.3)
    if title:
        ax.set_title(title)
    plt.show()


def vectors(*vs, labels=None, title=None):
    data = vs[0] if len(vs) == 1 else np.vstack(vs)
    _plane(data, labels, title, arrows=True)


def points(P, labels=None, title=None, lines=None):
    _plane(P, labels, title, arrows=False, lines=lines)


def bars(values, labels=None, title=None):
    values = np.asarray(values, dtype=float).ravel()
    labels = labels if labels is not None else [str(i) for i in range(len(values))]
    fig, ax = plt.subplots(figsize=(6, 0.4 * len(values) + 1))
    ax.barh(range(len(values)), values)
    ax.set_yticks(range(len(values)), labels)
    ax.invert_yaxis()
    ax.axvline(0, color="gray", lw=0.8)
    if title:
        ax.set_title(title)
    plt.show()
`

function toSource(text: string): string[] {
  const lines = text.replace(/\s+$/, '').split('\n')
  return lines.map((line, i) => (i < lines.length - 1 ? `${line}\n` : line))
}

export function buildNotebook(title: string, code: string): string {
  const cell = (cellType: 'markdown' | 'code', text: string) => cellType === 'code'
    ? { cell_type: 'code', metadata: {}, execution_count: null, outputs: [], source: toSource(text) }
    : { cell_type: 'markdown', metadata: {}, source: toSource(text) }

  return JSON.stringify({
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      kernelspec: { name: 'python3', display_name: 'Python 3', language: 'python' },
      language_info: { name: 'python' },
    },
    cells: [
      cell('markdown', `# ${title}\n\nЯчейка из лаборатории учебника. Сначала запусти ячейку с помощниками, потом код.`),
      cell('code', NOTEBOOK_HELPERS),
      cell('code', code),
    ],
  }, null, 1)
}

export function downloadNotebook(filename: string, title: string, code: string): void {
  const blob = new Blob([buildNotebook(title, code)], { type: 'application/x-ipynb+json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.ipynb') ? filename : `${filename}.ipynb`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1_000)
}
