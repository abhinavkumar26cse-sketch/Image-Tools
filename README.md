# ImageTools

A responsive, browser-based image utility website starter.

## Included tools
- Compress an image to JPG with adjustable quality
- Convert one or more JPG, PNG or WebP images into a PDF
- Resize an image to custom pixel dimensions
- Convert images between JPG, PNG and WebP

## Run locally
1. Extract the ZIP.
2. Open the `ImageTools` folder in Visual Studio Code.
3. Open `index.html` in a browser, or use the VS Code Live Server extension.
4. Internet is required to load the jsPDF CDN for PDF creation and Google Fonts for the design.

No backend is required for this starter. Supported image processing is done in the browser.

## Important notes before public launch
- This is a front-end starter, not a production-ready clone of iLovePDF.
- The app accepts JPG, PNG and WebP images up to 20 MB each.
- JPG compression uses browser canvas encoding. Compression results vary; a file can occasionally become larger.
- Animated images, SVG, HEIC/HEIF, TIFF, password-protected PDFs, OCR and PDF-to-image conversion are not included.
- Add privacy/terms pages, accessibility testing, cross-browser testing, abuse protections and analytics consent before launching commercially.
- Check third-party library licences and CDN availability before deploying.
