import streamlit as st

# Function to read the content of your local files
def load_file(filename):
    try:
        with open(filename, 'r', encoding='utf-8') as f:
            return f.read()
    except FileNotFoundError:
        return f""

# 1. Load the content from your three separate files
html_code = load_file("index.html")
css_code = load_file("styles.css")
js_code = load_file("app.js")
