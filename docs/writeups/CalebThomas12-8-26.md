# Project Progress Write-Up — December 8, 2026

## Overview

Today, I continued developing the paper review page by connecting it to a free plagiarism comparison API. I focused on sending paragraphs separately, showing the results clearly, and being transparent about the checker’s limits and how paper text is handled.

## Work Completed

- Connected the paper review page to the FreeAPIHub plagiarism checker through a server-side Express route.
- Updated the route to split submitted text into paragraphs and check up to three paragraphs at a time.
- Added limits of 20 paragraphs per review and 1,000 words per paragraph to match the API’s stated constraints.
- Updated the results page to show a separate similarity percentage and any reported sentence matches for each paragraph.
- Added request rate limiting, a timeout, and error messages for failed paragraph checks.
- Clarified that paper text is sent to FreeAPIHub when the user clicks the review button, and that a similarity result is not proof of plagiarism or AI authorship.
- Tested the API with synthetic text. The service returned a successful response, but did not flag a sentence repeated seven times in the same submission.

## Challenges and Lessons Learned

The API is easy to connect, but its results should not be treated as definitive. In the synthetic test, it marked repeated text as unique, which shows that it can miss matches. Checking paragraphs separately organizes the results and keeps each API request within its word limit, but does not make the API’s source matching more reliable.

The check also depends on the external service being available and on its ability to recognize a source. The project should present results as possible text matches, not as a final judgment about plagiarism. The current tool does not detect AI authorship.

## AI Usage

AI assistance was used to help implement the Express API route and update the browser-side paper review flow. The API was tested with synthetic text rather than a student's paper.

## Next Steps

- Test the complete review flow through the running website, including API errors and paragraphs at the word limit.
- Compare the API’s results against known source passages to evaluate whether it is useful for this project.
- Review the provider’s privacy and data-retention terms before encouraging users to submit papers.
- Consider a more reliable comparison service if testing shows that this API misses too many matches.
