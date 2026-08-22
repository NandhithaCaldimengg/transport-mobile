# Goal Description

The user wants the "Download Receipt" feature in the mobile app to generate a PDF, just like it does in the web version, instead of showing a "Not Supported" alert.

## Proposed Changes

Currently, the web platform generates the PDF entirely on the device using a Javascript library called `jspdf`. It draws text and lines, and saves the file. 

We can replicate this exact logic in the mobile app without needing any complicated native PDF libraries! 

### [NEW] Package Installation
- Run `npm install jspdf` in the `Transport_Mobile` folder. *(Since this is a pure JavaScript library, you will NOT need to rebuild the app with `npm run android`!)*

### [MODIFY] DashboardScreen.tsx
- Import `jsPDF` from `jspdf`.
- Create a new function `downloadPDF(ride)` that copies the exact PDF drawing logic (fonts, lines, and layout) from the web `Dashboard.jsx`.
- Instead of using `doc.save()` (which only works in a web browser), we will tell `jspdf` to output the PDF as a raw `base64` string.
- We will then use the `react-native-fs` module (which we installed earlier) to write that string into a real `.pdf` file on the Android device's internal storage: `RNFS.writeFile(path, pdfBase64, 'base64')`.
- Finally, we will show a success alert with a "View PDF" button. When clicked, it will use `react-native-file-viewer` to instantly open the PDF on the user's phone!

## Verification Plan

1. Install `jspdf`.
2. Update `DashboardScreen.tsx` with the new logic.
3. Test clicking the "Download Receipt" button on the mobile app.
4. Verify the success alert appears and clicking "View PDF" opens the generated file correctly.
