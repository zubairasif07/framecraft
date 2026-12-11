# Framecraft

Framecraft adds a reusable row of logos and a footer to batches of photos. Images are processed locally in your browser; there is no AI service, server upload, or account required.

## Run the app

From the project root:

```powershell
Set-Location .\frontend
npm install
npm run dev
```

Open the local address printed by Vite.

## Brand a photo batch

1. Add one or more JPG, PNG, or WebP photos.
2. Upload one or more logos (transparent PNGs work best); they appear together in a row.
3. Drag the logo row in the preview to position it, and edit the footer text, colors, size, and alignment.
4. Choose an optional social-media size (Instagram, Facebook, LinkedIn, or X). For center-cropped sizes, drag each photo in the preview to choose its framing, or use **Center crop** to reset it. Use **Adjust crop** to edit a photo after processing.
5. Choose an output format and select **Brand & resize all photos**.
6. Download individual photos or download the successful results as a ZIP.

Photos are processed one at a time in the browser to limit memory use. If a photo cannot be decoded or exported, its error is shown and the remaining photos continue processing.

The Laravel application in `backend/` remains available for future server-side features; the photo editor does not require it.
