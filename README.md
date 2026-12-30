
# FileSure CIN & LLPIN Validator

A responsive web application for validating and decoding Indian Corporate Identity Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs).

Developed as part of the FileSure AI Builder take-home project.

## Problem Statement

Chartered accountants, lawyers, compliance professionals and business owners often work with large lists of corporate identifiers. Manually checking these identifiers can be time-consuming and error-prone.

This application simplifies the process by validating multiple identifiers, identifying formatting errors and decoding available corporate information in a single interface.

## Features

- Bulk CIN and LLPIN format validation
- Automatic validation after a short typing pause
- TXT, CSV and Excel (.xlsx) file upload
- Automatic identifier column suggestion with manual selection
- Excel worksheet selection and import preview
- Interactive dashboard showing total, valid and invalid identifiers
- Colour-coded CIN format breakdown
- Specific validation error messages
- Search, filtering, sorting and pagination
- Individual identifier and bulk result copying
- Download results as Excel or CSV
- Sample identifiers and Clear All functionality
- Responsive desktop and mobile layouts
- Local browser-based file processing

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Interactive user interface |
| TypeScript | Type-safe application logic |
| Tailwind CSS | Responsive styling |
| Vite | Development server and production build |
| Vitest | Automated testing |
| Papa Parse | CSV parsing |
| read-excel-file | Excel file import |
| write-excel-file | Excel file export |
| Lucide React | Interface icons |

## System Architecture

The application follows a client-side architecture.

```mermaid
flowchart TD
    A[Paste identifiers] --> C[Input processing]
    B[Upload TXT, CSV or Excel] --> D[File parser]
    D --> C
    C --> E[Identifier classification]
    E --> F[CIN validation]
    E --> G[LLPIN validation]
    F --> H[Structured validation results]
    G --> H
    H --> I[Interactive results dashboard]
    I --> J[Search, filter, sort and pagination]
    J --> K[Copy or download results]
```

The validation engine, file parser and interface are separated to improve maintainability and testing.

A backend, database or machine learning model is not required because identifier format validation follows deterministic rules.

Files are processed locally in the user's browser rather than being uploaded to an application server.

## CIN Validation

A CIN consists of 21 alphanumeric characters.

Example: `L17110MH1973PLC019786`

| Segment | Meaning |
|---|---|
| L | Listing status |
| 17110 | Industry code |
| MH | State code |
| 1973 | Incorporation year |
| PLC | Company type |
| 019786 | Registration number |

The validation engine checks character count, listing status, numeric and alphabetic segments, recognized state codes, recognized company-type codes and incorporation year.

## LLPIN Validation

The supported LLPIN format consists of three alphabetic characters, a mandatory hyphen and four digits.

Example: `AAA-1234`

| Input | Expected result |
|---|---|
| AAA-1234 | Valid format |
| AAA1234 | Invalid - missing hyphen |
| AAA-12B4 | Invalid - incorrect numeric segment |
| aaa-1234 | Valid after uppercase normalization |

Lowercase input and surrounding whitespace are normalized. Mandatory characters are not silently inserted.

State, listing status and incorporation year cannot be decoded from an LLPIN and are displayed as not encoded.

## Project Structure

```text
src/
├── components/
│   ├── InputSection.tsx
│   ├── FileUpload.tsx
│   └── ResultsDashboard.tsx
├── data/
│   ├── stateCodes.ts
│   └── companyTypes.ts
├── lib/
│   ├── validation.ts
│   └── fileParser.ts
├── App.tsx
└── index.css

tests/
├── validation.test.ts
└── llpin.test.ts
```

## Getting Started

### Prerequisites

- Node.js 22.12 or newer
- npm
- Git

### Install dependencies

```bash
npm ci
```

### Start the development server

```bash
npm run dev
```

Open the local address displayed in the terminal.

### Run automated tests

```bash
npx vitest run
```

### Check dependency vulnerabilities

```bash
npm audit
```

### Build for production

```bash
npm run build
```

### Preview the production build

```bash
npm run preview
```

## Testing

The project was tested at multiple levels.

| Testing area | Coverage |
|---|---|
| Unit testing | 13 CIN test cases and 12 LLPIN and bulk validation test cases |
| Integration testing | File parsing, validation and result rendering |
| Functional testing | Uploads, exports, search, filters, sorting and pagination |
| Responsive testing | Desktop and mobile screen sizes |
| Performance testing | Synthetic datasets containing up to 5,000 identifiers |
| Dependency audit | Zero vulnerabilities reported after dependency updates |
| Production build | Successfully completed |

During development, an LLPIN normalization issue was identified through testing. The validator was corrected to reject missing hyphens, and the corresponding automated tests were updated.

## Design Decisions

- Rule-based validation was selected instead of machine learning to provide deterministic and explainable results.
- Client-side processing reduces infrastructure requirements and avoids sending uploaded identifiers to a backend.
- Automatic column suggestions reduce manual work while allowing users to override incorrect suggestions.
- Pagination keeps large result sets manageable.
- Muted colours, clear error indicators and responsive layouts improve usability.
- Excel and CSV export provide flexibility for different business workflows.

## Limitations

- The application validates identifier formats, not actual company registration or existence.
- It does not retrieve live MCA master data.
- Industry codes are extracted as numeric segments rather than verified against a complete industry database.
- State and company-type recognition depends on the reference mappings included in the project.
- File uploads are restricted to TXT, CSV and XLSX, with a 10 MB file-size limit.
- Very large datasets may be affected by available browser memory and device performance.

## Reference Sources

- [Ministry of Corporate Affairs](https://www.mca.gov.in/)
- [MoSPI - Report on MCA21 and CIN structure](https://mospi.gov.in/sites/default/files/publication_reports/HLC_report_25mar09.pdf#page=159)
- [Annual Survey of Industries - CIN format](https://des2.mahaonline.gov.in/files/survey/Instruction_set_Revised_201819.pdf#page=22)
- [MCA - Registered LLP examples](https://www.mca.gov.in/Ministry/pdf/List%20of%20LLPs-2010.pdf)
- [MCA - Find LLPIN](https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html)

## AI-Assisted Development

ChatGPT was used throughout requirement analysis, architecture discussions, implementation, debugging, testing and UI refinement.

Development decisions and corrections were reviewed through iterative testing. The original AI conversation exports will be included in the `ai-chats/` directory for submission.

## Disclaimer

This application is an independent take-home project developed for FileSure's recruitment assessment. It is not an official MCA verification service.
