Refer to the project README for essential context.

## Git

After completing or updating any work that should be committed, include a suggested commit message in your reply
matching the commit conventions of the project. The commit message should focus on the overall active task being
implemented, not just the previous incremental turn.

Don't proactivley commit changes or amend existing commits unless explicitly requested.

## Tests

Test tricky domain logic such as date and recurrence behavior. Test tricky persistence logic such as decoding and
versioning. Add regression tests whenever a bug is found. Don't bother testing every UI detail or chasing coverage for
its own sake.

Prefer self-contained tests and tolerate modest setup duplication. Do not introduce test helpers solely to deduplicate
small amounts of setup.

## Documentation

Do not clutter documentation with noise from work iterations and intermediate thoughts. Write in a way that is easy to
understand for future readers whom may have less context. Use simple sentences. Use plain language. Use concrete
examples if something is tricky to explain in the general.

## Code

Simplicity, uniformity, and elegance matter. Optimize for how easily someone can understand and change the code in the
future. Model distinct domain concepts separately when they have different behavior or lifecycles. Prefer obvious names
and straightforward control flow. Avoid compressing code into dense expressions that are unreadable. Prefer duplication
over abstraction (WET over DRY). Most of the time, duplication is preferred over extracting shared logic prematurely.
Split components around clear responsibilities. Keep local naming for a given type or concept consistent with naming
throughout the codebase.
