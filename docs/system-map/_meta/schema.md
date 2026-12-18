# System Map — Card Schema

## Object cards

Object cards use `type: object`, a `cluster`, and the closed `universe` values `live`, `leftover`, or `ghost`. `review` is `inspected`, `stale`, or `stub`. Every inspected card includes `reviewed-on`, `revision`, `entity`, and citations to source paths and lines.

Required sections: one-sentence identity; `Why this shape`; `Shape`; `Connected to`; `If you change this` with first-order `Hits` and `Does not hit`; `Surfaces`; and `See`.

## Process cards

Process cards use `type: process`, `universe`, `review`, `consumes`, and `produces`. Describe only flows that exist in code or are followed in the repository. Separate a registered route from an end-to-end user flow; mark incomplete integrations in `implementation` and state the evidence.

Required sections: `Input → Movement → Output`; `Why this shape`; numbered `Steps` with citations; `If you change this`; `Surfaces`; and `See`.

## Deliberate adaptation

The ICM reference asks for a branch or commit before a card is called verified. This workspace has no root revision, so cards use `review: inspected` plus the explicit unversioned snapshot note instead of claiming commit-verified status. Keep that exception until the root has a revision.
