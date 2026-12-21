# Jargon-Free Summarizer

Paste in a long, complicated text and get a plain-English summary back, in short, medium or long form.

**[Try the app here](https://lexi-jargon-free-summarizer.streamlit.app)**

> **Status: online.** The summarizer (Steps 0–12) and the web page (Steps 13–17) are finished, and the app runs on Streamlit Community Cloud. I'm still testing it with different kinds of text.

## The idea

A lot of useful information is buried in long texts full of technical words. This app lets anyone:

1. Paste in a large block of text, or upload a `.txt` or `.pdf` file, up to 100,000 characters (about 16,000 words).
2. Choose a **Short**, **Medium** or **Long** summary.
3. Read an explanation in everyday language, with a glossary of the hard words underneath.
4. Ask Lexi follow-up questions about the text.

| Option | What you get |
|---|---|
| **Short** | A couple of sentences with only the main point |
| **Medium** | One paragraph plus a few key bullet points |
| **Long** | A breakdown with small headings, explaining each part |

The project started as an idea for a browser extension that explains jargon. I changed it to a web app so that I could build it in Python and apply what I learned in NVIDIA's *Building LLM Applications with Prompt Engineering* course.

## Who built what

| Part | Built by | What it covers |
|---|---|---|
| **Backend** | Me | Connecting to the model, writing the prompts, building the chains, and splitting and combining long texts |
| **Frontend** | AI (Claude Code, by Anthropic) | The Streamlit page: text box, length picker, button, loading and error messages, layout, and the guide character, Lexi |

I wrote the backend code myself to practice what I have learned. Claude also wrote the step-by-step guide in the comments of `app.py`, and helped by explaining concepts and checking my code.

The two parts meet at one function, `summarize(text, length_choice)`. The frontend calls it and shows whatever it returns.

## How it works

```
Pasted text
    │
    ├── short enough ──────────────────────────────► summarize directly ──┐
    │                                                                     ├──► plain-English summary
    └── too long ──► split into chunks ──► summarize each ──► combine ────┘
```

Splitting a long text, summarizing each piece and then combining the results is called **map-reduce**.

## Built with

- **Python**
- **LangChain** for prompt templates and chains
- **NVIDIA's hosted API** for the model, `nvidia/nemotron-3.5-lightning-30b-a3b`
- **pypdf** for reading PDF files
- **Streamlit** for the web page, with a custom guide character, Lexi, drawn in SVG (in the `ui` folder)
- **Streamlit Community Cloud** for hosting

## Progress

### Backend (me)

- ✅ **Step 0:** Set up the virtual environment, packages and API key
- ✅ **Step 1:** Import the tools
- ✅ **Step 2:** Load the API key and check that it's there
- ✅ **Step 3:** Connect to the model
- ✅ **Step 4:** Define what Short, Medium and Long mean
- ✅ **Step 5:** Write the system message (the rules the model follows)
- ✅ **Step 6:** Build the prompt template
- ✅ **Step 7:** Connect the template, model and output parser into a chain
- ✅ **Step 8:** Test all three lengths and improve the prompts
- ✅ **Step 9:** Split long text into chunks
- ✅ **Step 10:** Summarize every chunk
- ✅ **Step 11:** Combine the chunk summaries into one
- ✅ **Step 12:** Put it all into one `summarize()` function

### Frontend (AI)

- ✅ **Step 13:** Create the page with a title and short description
- ✅ **Step 14:** Add the text box, length picker and button
- ✅ **Step 15:** Check for empty or overly long text
- ✅ **Step 16:** Show the summary, with a loading indicator
- ✅ **Step 17:** Show friendly error messages

### Both

- ⬜ **Step 18:** Test the finished app with different kinds of text

### Extras, if there's time

- ✅ **Step 19:** A jargon glossary under the summary, made at the same time
- ✅ **Step 20:** Follow-up questions
- ✅ **Step 21:** File upload (`.txt` and `.pdf`)
- ✅ **Step 22:** Put the app online

## The online version

The app is at [lexi-jargon-free-summarizer.streamlit.app](https://lexi-jargon-free-summarizer.streamlit.app).

- **It updates itself.** Whenever a change is merged into `main`, the online app picks it up.
- **It sleeps after 12 hours without visitors.** If you see a sleeping page, click the button to wake it up. It can take a moment to start.
- **The API key isn't in this repository.** It's stored in the app's private Secrets settings.

## Run it yourself

You'll need Python and a free API key from [build.nvidia.com](https://build.nvidia.com). These commands are for Windows PowerShell.

1. Download the project:

   ```powershell
   git clone https://github.com/weixin637-hub/Jargon-Free-Summarizer.git
   cd Jargon-Free-Summarizer
   ```

2. Create and activate a virtual environment:

   ```powershell
   python -m venv .venv
   Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
   .\.venv\Scripts\Activate.ps1
   ```

3. Install the packages:

   ```powershell
   python -m pip install -r requirements.txt
   ```

4. Create a file named `.env` in the project folder and add your key:

   ```
   NVIDIA_API_KEY=your-key-here
   ```

5. Start the app. It opens in your browser:

   ```powershell
   streamlit run app.py
   ```

## Good to know

- **Don't paste private or confidential text.** Whatever you paste is sent to NVIDIA's servers, and their trial terms don't allow personal or confidential data.
- **The online app is a small demo.** It uses NVIDIA's free API, which is for testing only and limits how many requests can be made. If the app says the AI service is busy, wait a minute and try again. A full public launch would need a paid plan or a different provider.
- **Summaries can contain mistakes.** Check the original text for anything important.

## License

[MIT](LICENSE)
