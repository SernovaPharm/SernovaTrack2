# 6.25

## Exported image: readable columns
- The PNG width now follows the number of columns (640 / 760 / 860 / 980 px), cell padding grew from 7 to 11 px horizontally, and every column has a thin vertical separator in the header and in the rows. Date and time can no longer touch or overlap.

## Download button works inside the app
- In a normal browser the button is still a plain download link and really saves the PNG.
- Inside the Android app it now sends the PNG to the native bridge (`saveFile`) instead of relying on `<a download>`, which a WebView without a download handler ignores. It shows "Saving…", then "Saved to Downloads: <name>", or a clear message to press and hold the image if the installed app is too old to answer.
