from flask import Flask, render_template, request, jsonify
from structures.stack import Stack
from structures.queue import Queue
from structures.linked_list import DoublyLinkedList
from structures.search import SearchHistory
from structures.trie import Trie

app = Flask(__name__)

# --- DS INITIALIZATION ---
# Navigation (Stacks)
back_stack = Stack()
forward_stack = Stack()
current_url = "https://google.com"

# Tabs (Linked List)
tabs_list = DoublyLinkedList()
tabs_list.append("Google")
tabs_list.append("YouTube")

# Downloads (Queue)
downloads_queue = Queue()

# History (Array for Search)
history = SearchHistory()
history.add_history("https://google.com")
history.add_history("https://youtube.com")
history.add_history("https://github.com")

# Autocomplete (Trie)
url_trie = Trie()
for url in ["google.com", "github.com", "gmail.com", "youtube.com", "ycombinator.com"]:
    url_trie.insert(url)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/state', methods=['GET'])
def get_state():
    return jsonify({
        'current_url': current_url,
        'back_stack': back_stack.get_all_items(),
        'forward_stack': forward_stack.get_all_items(),
        'tabs': tabs_list.get_all_nodes(),
        'queue': downloads_queue.get_all_items(),
        'history': history.get_all_history()
    })

# --- NAVIGATION (STACKS) ---
@app.route('/navigate', methods=['POST'])
def navigate():
    global current_url
    data = request.json
    new_url = data.get('url')
    if new_url:
        if current_url:
            back_stack.push(current_url)
        current_url = new_url
        # Clear forward stack when navigating to a new URL
        while not forward_stack.is_empty():
            forward_stack.pop()
        history.add_history(new_url)
        
        # Add to Trie for autocomplete
        clean_url = new_url.replace("https://", "").replace("http://", "")
        url_trie.insert(clean_url)
    return get_state()

@app.route('/back', methods=['POST'])
def go_back():
    global current_url
    if not back_stack.is_empty():
        if current_url:
            forward_stack.push(current_url)
        current_url = back_stack.pop()
    return get_state()

@app.route('/forward', methods=['POST'])
def go_forward():
    global current_url
    if not forward_stack.is_empty():
        if current_url:
            back_stack.push(current_url)
        current_url = forward_stack.pop()
    return get_state()

# --- TABS (LINKED LIST) ---
@app.route('/add_tab', methods=['POST'])
def add_tab():
    data = request.json
    tab_name = data.get('tab_name')
    if tab_name:
        tabs_list.append(tab_name)
    return get_state()

@app.route('/close_tab', methods=['POST'])
def close_tab():
    data = request.json
    tab_name = data.get('tab_name')
    if tab_name:
        tabs_list.remove(tab_name)
    return get_state()

# --- DOWNLOADS (QUEUE) ---
@app.route('/add_download', methods=['POST'])
def add_download():
    data = request.json
    file_name = data.get('file_name')
    if file_name:
        downloads_queue.enqueue(file_name)
    return get_state()

@app.route('/process_download', methods=['POST'])
def process_download():
    processed = downloads_queue.dequeue()
    state = get_state().json
    return jsonify({
        'processed': processed,
        'state': state
    })

# --- HISTORY (SEARCHING) ---
@app.route('/search', methods=['POST'])
def search_history():
    data = request.json
    query = data.get('query')
    result = history.linear_search(query)
    state = get_state().json
    return jsonify({
        'result': result,
        'state': state
    })

# --- AUTOCOMPLETE (TRIE) ---
@app.route('/api/autocomplete', methods=['GET'])
def autocomplete():
    prefix = request.args.get('prefix', '').lower()
    suggestions, path_ids = url_trie.autocomplete(prefix)
    return jsonify({
        'suggestions': suggestions,
        'path_ids': path_ids,
        'trie_graph': url_trie.to_dict()
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
