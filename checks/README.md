# Checks before each update
`node checks/reports/check.js index.html` needs Playwright 1.63.0. Made-up data only; it never touches Firebase.
GitHub runs it on every pull request (Report check). A step's field moved? Update `prFacts_` in index.html, then the check.
