class Queue:
    """
    Custom Queue Implementation (FIFO - First In, First Out)
    Used to simulate a "Download Manager" in a browser.
    """
    def __init__(self):
        self.items = []

    def enqueue(self, item):
        """Add an item to the rear of the queue."""
        self.items.append(item)

    def dequeue(self):
        """Remove and return the front item of the queue."""
        if not self.is_empty():
            return self.items.pop(0)
        return None

    def front(self):
        """Return the front item of the queue without removing it."""
        if not self.is_empty():
            return self.items[0]
        return None

    def is_empty(self):
        """Check if the queue is empty."""
        return len(self.items) == 0

    def get_all_items(self):
        """Return a copy of all items in the queue.
        The first element in the list is the front of the queue."""
        return self.items.copy()
