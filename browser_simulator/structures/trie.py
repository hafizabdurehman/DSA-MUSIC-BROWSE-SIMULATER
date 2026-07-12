import uuid

class TrieNode:
    def __init__(self, char: str):
        self.id = str(uuid.uuid4())
        self.char = char
        self.children = {}  # dictionary mapping char -> TrieNode
        self.is_end_of_word = False

class Trie:
    def __init__(self):
        self.root = TrieNode("") # Root node has an empty string

    def insert(self, word: str):
        current = self.root
        for char in word:
            if char not in current.children:
                current.children[char] = TrieNode(char)
            current = current.children[char]
        current.is_end_of_word = True

    def search_prefix(self, prefix: str):
        """
        Travels down the Trie based on the prefix.
        Returns the node where the prefix ends, and a list of node IDs in the path.
        """
        current = self.root
        path_ids = [current.id]
        
        for char in prefix:
            if char not in current.children:
                return None, path_ids
            current = current.children[char]
            path_ids.append(current.id)
            
        return current, path_ids

    def get_all_words(self, node: TrieNode, prefix: str):
        """Recursively finds all complete words branching from this node."""
        results = []
        if node.is_end_of_word:
            results.append(prefix)
            
        for char, child_node in node.children.items():
            results.extend(self.get_all_words(child_node, prefix + char))
            
        return results

    def autocomplete(self, prefix: str):
        """Returns autocomplete suggestions and the path taken."""
        node, path_ids = self.search_prefix(prefix)
        if not node:
            return [], path_ids
        
        suggestions = self.get_all_words(node, prefix)
        return suggestions, path_ids

    def to_dict(self):
        """Converts the entire Trie into vis-network compatible nodes and edges."""
        nodes = []
        edges = []

        def traverse(node, level):
            # The root node label is just 'Root', others are their character
            label = "Root" if level == 0 else node.char
            
            # If it's the end of a word, we can highlight it differently in JS if we want
            nodes.append({
                "id": node.id,
                "label": label,
                "is_end": node.is_end_of_word,
                "level": level
            })

            for child_char, child_node in node.children.items():
                edges.append({
                    "from": node.id,
                    "to": child_node.id
                })
                traverse(child_node, level + 1)

        traverse(self.root, 0)
        return {"nodes": nodes, "edges": edges}
