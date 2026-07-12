class Stack:
    """
    Custom Stack Implementation (LIFO - Last In, First Out)
    Used to simulate "Recently Closed Tabs" in a browser.
    """
    def __init__(self):
        self.items = []

    def push(self, item):
        """Add an item to the top of the stack."""
        self.items.append(item)

    def pop(self):
        """Remove and return the top item of the stack."""
        if not self.is_empty():
            return self.items.pop()
        return None

    def peek(self):
        """Return the top item of the stack without removing it."""
        if not self.is_empty():
            return self.items[-1]
        return None

    def is_empty(self):
        """Check if the stack is empty."""
        return len(self.items) == 0

    def get_all_items(self):
        """Return a copy of all items in the stack. 
        The last element in the list is the top of the stack."""
        return self.items.copy()
