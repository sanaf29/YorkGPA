# York GPA

A Vue 3, TypeScript and Vite app for York students. All course data stays in browser local storage. Use Export to save a JSON backup before clearing storage or moving devices. The example transcript is fictional.

## Run on your Mac

1. Install Node.js 24 and open the extracted YorkGPA folder in VS Code.
2. Open Terminal → New Terminal. Run `npm ci` once to install the dependencies.
3. Run `npm run dev` whenever you want to use the calculator. Your browser opens [the local app](http://127.0.0.1:5173/). Press Control+C in the terminal to stop it.
4. Choose Add course to begin with a blank transcript or Try sample data to explore.

Use the same browser profile and local address to return to saved grades. If you already have grades in another copy, use Export there and Import here. Keep your backup outside the project folder. Clear sample data before entering your own grades.

This standalone project has no hosted site configuration. Starting the development server only listens on this computer. No account is required.

## Development

Run `npm test` for the calculation tests and `npm run build` to type-check and build the static app in dist.

## Rules and scope

- src/gpa.ts contains the weighted average, most recent letter-grade selection, course-code normalization, recent credit estimate, target calculations and backup validation.
- src/roadmap.json lists selected courses. Each inner array specifies alternatives. All groups must be satisfied. The gpa flag adds the 4.50 EECS check. Review entries require external verification.
- src/App.vue contains the editor, backup actions, planner, retake ranking and selected 2023–24 degree checks. src/Overview.vue shows the summary and src/Roadmap.vue displays course dependencies.
- The default major is EECS excluding second-digit 5 courses, with MATH 1019 and 1028 recognized as cross-listings. A manual override only modifies the displayed major average. The EECS prerequisite calculation uses EECS rules.
- The last 60 graded credits are a configurable planning estimate. Partial boundary terms are weighted proportionally. Pass/fail and transfer credits can count toward degree progress. Exclusions, program changes, other equivalents and degree applicability need individual verification.
- Use the year the term ends in for full-year courses. This tool is independent of York and does not access student records.

## References

- [York grading](https://www.yorku.ca/science/students/current-students/my-degree/grades/)
- [Lassonde advising](https://lassonde.yorku.ca/student-life/required-advising)
- [Lassonde calendar](https://2026-2027.calendars.students.yorku.ca/faculty-rules/lassonde-school-engineering)
- [BA Honours Computer Science checklist](https://lassonde.yorku.ca/wp-content/uploads/2023-2024-Degree-Checklist-BA-H-Computer-Science.pdf)
- [CourseDelta](https://coursedelta.yorku.dev/graph/?dept=eecs_math)
