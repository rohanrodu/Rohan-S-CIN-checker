# CIN and LLPIN checker

Check the format of Indian company numbers (CIN) and LLP numbers (LLPIN), one at a time or as a whole list.

**Live demo:** https://rohan-s-cin-checker.vercel.app/

> "Valid" means the format is correct. It does **not** mean the company exists or is active. Confirm on [mca.gov.in](https://www.mca.gov.in/).

## Features

- Paste many numbers, one per line (up to 20,000 lines)
- Upload `.docx`, `.xlsx`, `.xlsm`, `.ods`, `.csv`, `.tsv` or `.txt` files (up to 5 MB)
- Three results: **Valid**, **Warning** and **Invalid**, with the reason
- Reads listing status, state, year and company type from a CIN
- Suggests a fix for common typing mistakes, without changing your input
- Marks duplicate lines
- Search, filter, copy, CSV download and print
- Light and dark theme, works on phones

## Privacy

Files and numbers are processed in your browser. They are not uploaded.

## How it works

A CIN has 21 characters. Example: `L17110MH1973PLC019786`

| Part | Meaning |
|---|---|
| `L` | Listed (`U` means unlisted) |
| `17110` | Industry code |
| `MH` | State |
| `1973` | Year of registration |
| `PLC` | Company type |
| `019786` | Registration number |

An LLPIN is 3 letters, a hyphen and 4 digits. Example: `AAA-1234`

## Run it locally

No installation or build step. Download the files and open `index.html` in a modern browser.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page layout and security policy |
| `style.css` | Design, themes, phone and print layout |
| `script.js` | Checking rules, file reading and results |

Built with plain HTML, CSS and JavaScript, with no libraries.

## Limitations

- It does not check the MCA database.
- State and company type codes come from non-government references and general knowledge, so they may be incomplete.
- The industry code is not checked against a list.
- Very old years, such as `0001`, are currently accepted.
- The line counter does not update after loading an example or a file, or after Clear.
- Old `.doc` and `.xls` files, PDFs and scanned images are not supported.
