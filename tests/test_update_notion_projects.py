import unittest

from scripts.update_notion_projects import clean, render, replace_region, START, END


class RendererTests(unittest.TestCase):
    def test_escape_untrusted_text(self):
        self.assertEqual(clean("<script>| `"), "&lt;script&gt;&#124; &#96;")

    def test_no_items(self):
        self.assertIn("公開指定", render([]))

    def test_deterministic(self):
        items = [{"name": "abc", "url": "https://github.com/UtakataKyosui/abc",
                  "description": "One", "status": "進行中"}]
        self.assertEqual(render(items), render(items))

    def test_region_only(self):
        original = "hello\n" + START + "\nold\n" + END + "\nfooter"
        result = replace_region(original, "new")
        self.assertEqual(result, "hello\n" + START + "\nnew\n" + END + "\nfooter")

    def test_marker_missing(self):
        with self.assertRaises(ValueError):
            replace_region("no markers", "bad")

    def test_marker_duplicate(self):
        with self.assertRaises(ValueError):
            replace_region(START + START + END, "bad")


if __name__ == "__main__":
    unittest.main()
