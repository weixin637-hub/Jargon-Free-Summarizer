"""The look of the page: Lexi, her monitor, the background and the copy button.

app.py uses add_style(), add_background(), save_lexi_space(), show_warning(), show_lexi(), show_character_count()
show_glossary() and show_copy_button().
Nothing in here talks to the model.
"""

from base64 import b64encode
from html import escape
from pathlib import Path

import streamlit as st

FOLDER = Path(__file__).parent
LEXI_FACE = str(FOLDER / "lexi_face.png")  # her picture in the chat

# Lexi changes pose while she waits. Set this to False for the first version,
# where she only leans on the edge. Restart Streamlit after changing it.
IDLE_POSES = True


def read(name):
    return (FOLDER / name).read_text(encoding="utf-8")


def picture(name):
    """Turn a drawing in this folder into something CSS and HTML can use directly."""
    return "data:image/svg+xml;base64," + b64encode(read(f"{name}.svg").encode()).decode()


_lexi = st.components.v2.component(
    "lexi_guide", html=read("guide.html"), css=read("guide.css"), js=read("guide.js")
)

_rain = st.components.v2.component(
    "digit_rain",
    html='<canvas aria-hidden="true"></canvas>',
    css="canvas { position: fixed; inset: 0; width: 100%; height: 100%; z-index: -1; pointer-events: none; }",
    js=read("rain.js"),
)

_count = st.components.v2.component(
    "live_count",
    html="<p></p>",
    css="""
    p { margin: 0; font: 400 15px/24px var(--st-font); color: #dcebe3; }
    p.over { color: #ffdf9e; font-weight: 600; }
    """,
    js="""
    // Counts in the browser on every keystroke or paste. Python only gets the
    // text when the visitor clicks away, which is too late for a live count.
    export default function ({ data, parentElement }) {
        const line = parentElement.querySelector("p");
        const box = `.st-key-${data.box} textarea`;
        const show = (total) => {
            const over = total > data.limit;
            line.textContent = `${total.toLocaleString("en")} of ${data.limit.toLocaleString("en")} characters`
                + (over ? ". That's too long, so please shorten it." : "");
            line.classList.toggle("over", over);
        };
        const count = (text) => show([...text].length);  // counts an emoji as 1, like Python
        const typed = (event) => { if (event.target.matches?.(box)) count(event.target.value); };
        const current = document.querySelector(box);
        // A file has just filled the box if Python's number changed, and the box may need a moment to catch up.
        if (!current || line.start !== data.start) show(data.start); else count(current.value);
        line.start = data.start;
        setTimeout(() => { const now = document.querySelector(box); if (now) count(now.value); }, 300);
        line.stop?.();  // never listen twice when Streamlit re-runs
        document.addEventListener("input", typed);
        line.stop = () => document.removeEventListener("input", typed);
        return line.stop;
    }
    """,
)

_copy = st.components.v2.component(
    "copy_button",
    html='<button type="button">Copy</button>',
    css="""
    button {
        width: 100%; min-height: 48px; padding: 8px 16px; cursor: pointer;
        font: 600 16px var(--st-font); color: var(--st-text-color);
        background: transparent; border: 1px solid var(--st-border-color);
        border-radius: var(--st-button-radius);
    }
    button:hover { border-color: var(--st-primary-color); color: var(--st-primary-color); }
    button:focus-visible { outline: 3px solid var(--st-primary-color); outline-offset: 2px; }
    """,
    js="""
    export default function ({ data, parentElement }) {
        const button = parentElement.querySelector("button");
        button.textContent = "Copy";
        const copyOldWay = () => {  // for browsers that block the modern way
            const box = document.createElement("textarea");
            box.value = data;
            box.style.cssText = "position:fixed;opacity:0";
            document.body.append(box);
            box.select();
            const worked = document.execCommand("copy");
            box.remove();
            return worked;
        };
        button.onclick = async () => {
            const worked = await navigator.clipboard.writeText(data).then(() => true, copyOldWay);
            button.textContent = worked ? "Copied" : "Copy didn't work";
            setTimeout(() => { button.textContent = "Copy"; }, 2500);
        };
    }
    """,
)


def save_lexi_space(column):
    """Make an empty spot for Lexi, so the form doesn't jump down when she appears.

    On a phone she sits above the form, so her spot needs a height straight away.
    page.css sets the exact height a moment later. On a computer she's beside it.
    """
    on_phone = "Mobi" in st.context.headers.get("User-Agent", "")
    return column.container(key="lexi_space", height=396 if on_phone else "content", border=False)


def show_lexi(mood, line):
    """Show Lexi. mood is "idle", "ready", "thinking", "done" or "worried"."""
    _lexi(key="lexi", data={"mood": mood, "line": line, "idlePoses": IDLE_POSES})


def show_warning(text):
    """An amber strip with the pixel danger icon (danger.svg)."""
    st.html(
        f'<div class="privacy" role="note"><img alt="Warning" src="{picture("danger")}">'
        f"<p>{escape(text)}</p></div>"
    )


def show_character_count(box, start, limit):
    """A live count for the text box whose key is `box`."""
    _count(key="count", data={"box": box, "start": start, "limit": limit})


def show_glossary(terms):
    """The hard words and their meanings, in a card under the summary."""
    if terms is None:
        st.caption("I couldn't make the word list this time. Press Try again if you'd like one.")
    elif not terms:
        st.caption("No tricky words found in this text.")
    else:
        rows = "".join(f"<div><dt>{escape(t.word)}</dt><dd>{escape(t.meaning)}</dd></div>" for t in terms)
        st.html(f'<section class="glossary"><h3>Jargon explained</h3><dl>{rows}</dl></section>')


def show_copy_button(text):
    _copy(key="copy", data=text)


def add_style():
    """The page's colours, spacing and greenboard."""
    css = read("page.css")
    for name in ("board_light", "chalk_dust", "chalk_line", "chalk_mask", "chalk_tray"):
        css = css.replace(f"picture({name})", f"url({picture(name)})")
    # st.markdown, not st.html: it loads together with the page's text, so the text never shows unstyled
    st.markdown(f"<style>{css}</style>", unsafe_allow_html=True)


def add_background():
    """The falling 0s and 1s behind the page."""
    with st.container(key="rain"):
        _rain(key="digits")
