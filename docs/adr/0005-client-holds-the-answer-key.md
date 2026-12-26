# The client holds the answers, also during a Mock Test

`load()` in the study app server sends the study app client every row of the `Questions` tab with all 30 columns, correct answers and explanations included. The answer key is therefore in the browser while a Mock Test runs. The app has one user and only the owner can open it, so peeking cheats nobody else. In return, results and Copy prompt need no server call per question.

## Consequences

- Opening the app to a second user would show that user every answer.
