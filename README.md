# Clutch — Agentic AI for Prediction Markets 

**Watch. Predict. Resolve.**

Clutch is an agentic AI-powered prediction market creation and resolution platform that transforms livestreams into interactive, on-chain prediction experiences.

It automates market creation, visual observation, outcome evaluation, and approved market settlement on Solana.

[Launch Clutch](https://phix.up.railway.app) · [Download Chrome Extension](https://github.com/harry-sketch/Phix-Releases/releases)

## The Problem

Traditional prediction markets rely heavily on manual market creation and outcome resolution.

Clutch automates this lifecycle using AI agents, making prediction markets contextual, autonomous, and transparent.

## Market Resolution

```mermaid
flowchart TD
    A[Visual Observations] --> B[Resolution Agent]
    B --> C{Sufficient Evidence?}
    C -->|Yes| D[YES / NO Recommendation]
    C -->|No| E[Needs Review]
    D --> F[Approval & Settlement]
```

## Agentic AI Architecture

```mermaid
flowchart TD
    A[Livestream] --> B[Context Agent]
    B --> C[Analysis Agent]
    C --> D[Market Generation Agent]
    D --> E[Prediction Markets]
    E --> F[Vision Agent]
    E --> G[Market Assistant Agent]
    F --> H[Resolution Agent]
    H --> I[Solana Settlement]
```



Clutch evaluates visual observations against predefined resolution criteria. Insufficient or ambiguous evidence is flagged for further review rather than forcing an outcome.

## Key Features

- **Market Generation:** Automatically create contextual prediction markets.
- **Vision Agent:** Analyze sampled livestream frames.
- **Resolution Agent:** Evaluate evidence and recommend market outcomes.
- **Market Assistant:** Provide AI-powered market intelligence and uncertainty analysis.
- **Resolution Transparency:** Inspect reasoning, supporting observations, and settlement details.
- **On-chain Trading:** Buy and sell YES/NO shares through pm-AMM.
- **Portfolio:** Manage positions and claim eligible winnings.

## Getting Started

No local development setup is required.

1. [Download the Chrome extension](https://github.com/harry-sketch/Phix-Releases/releases).
2. Extract the ZIP file.
3. Open `chrome://extensions`.
4. Enable Developer mode.
5. Click **Load unpacked** and select the extracted folder.
6. Open a YouTube livestream and launch the extension.

## Built for Solana

Clutch integrates **pm-AMM** for on-chain market creation, trading, settlement, and claiming winnings.

- **Network:** Solana Devnet
- **Currency:** Mock USDC
- **AI Orchestration:** LangGraph
- **Release:** Alpha

## Roadmap

- Original visual evidence and independent verification.
- Improved autonomous resolution accuracy.
- Expanded livestream platform support.


---

**Clutch — Bringing agentic intelligence to prediction markets.**
