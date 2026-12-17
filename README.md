# Chartify

Chartify is a browser-based editor for creating diagrams with [Mermaid](https://mermaid.js.org/). Write a flowchart, sequence diagram, or Gantt chart as text, preview it as you edit, and export it for documentation or presentations. The optional AI Chart Suggester can turn a plain-language description into Mermaid code.

## Features

- Live diagram preview with syntax validation and error messages.
- Editor, preview, and split views with undo, redo, and a built-in syntax reference.
- Diagram themes, font controls, zoom, and preset aspect ratios.
- SVG, PNG, and PDF downloads, plus one-click copying of Mermaid source.
- AI-generated Mermaid snippets powered by Genkit and Gemini.

## Development setup

### Install dependencies

Use Node.js 20 or later and npm.

```bash
git clone https://github.com/nebula-breaker/chartify.git
cd chartify
npm ci
```

### Enable AI suggestions (optional)

Create a Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey) and add it to a `.env` file in the project root. [Genkit Google AI configuration](https://genkit.dev/docs/js/integrations/google-genai/)

```dotenv
GEMINI_API_KEY=your_gemini_api_key
```

Use the key for the **AI Chart Suggester**. Mermaid editing, preview, and export run in the browser. Keep `.env` local and restart the dev server after changing it.

### Start the development server

```bash
npm run dev
```

Open [localhost:9002](http://localhost:9002).

### Development commands

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check TypeScript types. |
| `npm run build` | Create a production build. |
| `npm start` | Serve the production build after `npm run build`. |
| `npm run genkit:dev` | Start the Genkit Developer UI for the AI flow. |
| `npm run genkit:watch` | Start Genkit and reload the flow when source files change. |

## Using Chartify

1. Paste Mermaid syntax into **Mermaid Code**, or describe a diagram in **AI Chart Suggester** and select **Suggest** to populate the editor.
2. Open **Preview** or **Both** to see the result. Use **Quick Reference** in the editor for common syntax.
3. Adjust the diagram's appearance, then choose **SVG**, **PNG**, or **PDF** in the preview to download it. Use **Copy code** to reuse the Mermaid source.

Paste this example into the editor to try a flowchart.

```text
flowchart TD
    A[Write Mermaid code] --> B[Preview the diagram]
    B --> C[Export the result]
```

## Project structure

| Path | Contents |
| --- | --- |
| [`src/app/`](src/app/) | Next.js routes, root layout, and global styles. |
| [`src/components/chart-editor.tsx`](src/components/chart-editor.tsx) | Editor, preview controls, and export actions. |
| [`src/components/mermaid-renderer.tsx`](src/components/mermaid-renderer.tsx) | Browser-side Mermaid rendering and syntax validation. |
| [`src/ai/`](src/ai/) | Genkit configuration and the chart suggestion flow. |

## Contributing

Fork the repository, create a branch for your change, and run `npm run typecheck` before opening a pull request. In the pull request, describe the change and how you verified it. Include a screenshot for visual changes.

## Credits

- The project started from a [Firebase Studio](https://firebase.studio/) starter.
- The app uses [Next.js](https://nextjs.org/), [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Tailwind CSS](https://tailwindcss.com/), and [shadcn/ui](https://ui.shadcn.com/).
- [Mermaid](https://mermaid.js.org/) renders diagrams, [jsPDF](https://github.com/parallax/jsPDF) generates PDF exports, and [Genkit](https://genkit.dev/) connects the app to [Gemini](https://ai.google.dev/).
- Thanks to everyone who has [contributed to Chartify](https://github.com/nebula-breaker/chartify/graphs/contributors).

## Support

For bugs, questions, or feature requests, open a [GitHub issue](https://github.com/nebula-breaker/chartify/issues). For rendering or export problems, include a minimal Mermaid example, your browser, and the steps to reproduce the issue.

### Buy me a coffee

If Chartify helps you, you can support its development by buying me a coffee.

<a href="https://www.buymeacoffee.com/RNkushwaha">
  <img align="left" src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" height="50" width="210" alt="Buy RNkushwaha a coffee" />
</a>
