import streamlit as st

# Load your HTML from a local file
def load_html_file(filename):
    with open(filename, 'r', encoding='utf-8') as f:
        return f.read()

html_content = load_html_file("index.html")

# Embed the HTML in your Streamlit app
st.html(html_content)
