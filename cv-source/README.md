# CV sources

LaTeX sources of the CV, based on Jake Gutierrez's [Jake's Resume](https://github.com/jakegut/resume)
template (MIT License).

| File                     | Builds                             |
| ------------------------ | ---------------------------------- |
| `rayen-zalila-cv-en.tex` | `public/cv/rayen-zalila-cv-en.pdf` |
| `rayen-zalila-cv-fr.tex` | `public/cv/rayen-zalila-cv-fr.pdf` |

## Rebuild the PDFs

**Overleaf (no install):** New Project → Upload Project → upload one `.tex` file → Recompile
(compiler: pdfLaTeX, the default) → Download PDF. Rename it to the name above and replace the file
in `public/cv/`.

**Locally:** install a TeX distribution ([MiKTeX](https://miktex.org) on Windows, MacTeX, or
TeX Live on Linux). The packages used (`lmodern`, `titlesec`, `enumitem`, `fancyhdr`,
`microtype`, `marvosym`, …) are standard; MiKTeX installs missing ones on first run. Then:

```bash
cd cv-source
pdflatex rayen-zalila-cv-en.tex
pdflatex rayen-zalila-cv-fr.tex
mv rayen-zalila-cv-en.pdf rayen-zalila-cv-fr.pdf ../public/cv/
rm -f *.aux *.log *.out
```

## Keep the /cv page in sync

The `/cv` page doesn't read these files: it renders `src/data/cv.ts`, which holds the same text.
When you change a `.tex` file, make the same change in `src/data/cv.ts`. The unit test
`src/data/cv.test.ts` (`pnpm test`) compares the two, section by section and bullet by bullet,
and fails if they differ.

If a French or English line breaks differently on the page than in the new PDF, that's usually
TeX squeezing a long line to fit. Mark that bullet `{ text: "…", tight: true }` in `cv.ts`.
