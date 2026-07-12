class SearchHistory:
    """
    Used to simulate searching through browser history.
    """
    def __init__(self):
        self.history = []

    def add_history(self, url):
        self.history.append(url)

    def linear_search(self, target):
        """
        Returns a dictionary containing the search path (indices checked)
        and the final found index.
        This allows the frontend to animate the search process step-by-step.
        """
        steps = []
        for index, item in enumerate(self.history):
            steps.append(index)
            if target.lower() in item.lower():
                return {'found': True, 'index': index, 'steps': steps, 'item': item}
        return {'found': False, 'index': -1, 'steps': steps, 'item': None}

    def get_all_history(self):
        return self.history.copy()
