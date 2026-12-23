import unittest
import tempfile
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from ml_utils import precision_at_k, write_json, read_json, escape_xml

class QualityRegression(unittest.TestCase):
    def test_precision_at_k_boundary(self):
        self.assertEqual(precision_at_k([], [], 1), 0)
        self.assertEqual(precision_at_k([1,0,1],[.9,.8,.2],2), .5)
        with self.assertRaises(ValueError):
            precision_at_k([1], [.9], 0)
    def test_ties_have_stable_order(self):
        self.assertEqual(precision_at_k([1,0],[.5,.5],1),1)
    def test_json_utf8(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/"out.json"
            write_json(p, {"label":"naïve résumé"})
            self.assertEqual(read_json(p),{"label":"naïve résumé"})
    def test_xml_escape(self):
        self.assertEqual(escape_xml('<x & "">'),'&lt;x &amp; &quot;&quot;&gt;')
if __name__=="__main__":
    unittest.main()
