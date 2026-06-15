import os
import xml.etree.ElementTree as ET
import urllib.request
import html
from flask import Flask, jsonify, render_template

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def fetch_and_parse_feed():
    try:
        # Fetching the feed using urllib
        req = urllib.request.Request(
            FEED_URL, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
            
        # Parse XML
        root = ET.fromstring(xml_data)
        
        # Atom feed namespace
        ns = {'atom': 'http://www.w3.org/2005/Atom'}
        
        entries = []
        for entry in root.findall('atom:entry', ns):
            title = entry.find('atom:title', ns)
            updated = entry.find('atom:updated', ns)
            summary = entry.find('atom:summary', ns)
            content = entry.find('atom:content', ns)
            link = entry.find('atom:link', ns)
            
            title_text = title.text if title is not None else "No Title"
            updated_text = updated.text if updated is not None else ""
            
            # Content or summary
            desc_text = ""
            if content is not None and content.text:
                desc_text = content.text
            elif summary is not None and summary.text:
                desc_text = summary.text
                
            link_href = ""
            if link is not None:
                link_href = link.attrib.get('href', '')
                
            # Formatting date
            date_display = updated_text
            if updated_text and len(updated_text) >= 10:
                date_display = updated_text[:10] # YYYY-MM-DD
                
            entries.append({
                'title': title_text,
                'date': date_display,
                'raw_date': updated_text,
                'content': desc_text,
                'link': link_href
            })
            
        return entries, None
    except Exception as e:
        return [], str(e)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    entries, error = fetch_and_parse_feed()
    if error:
        return jsonify({'success': False, 'error': error}), 500
    return jsonify({'success': True, 'data': entries})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
