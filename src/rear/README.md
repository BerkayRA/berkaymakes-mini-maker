# The first draft of a back

`weights.json` holds the numbers of a small network that draws the back of a mini from its front. The build packs it into `rear.gz`; `../js/25l-rear.js` runs it in the page. Nothing leaves the device.

**What it sees.** One entry per cell of the drawing: whether it is outline or a colour, the colour in OKLab, how high above the ground and how far from the middle it lies, and how tall the figure is.

**How it is built.** Eight layers of 3 × 3 cells with 32 channels, looking 1, 2, 4, 8, 1, 2, 4 and 1 cells far. In every layer a cell also learns what all cells of its own colour, and of the whole figure, have found. At the end every cell chooses among the colours of the drawing itself, so any palette works. All of it runs twice; the second pass sees what the first one thinks.

**How it was trained.** On pairs of fronts and backs drawn for BerkayMakes, on mixes of them (the head of one on the body of another, with parts from the parts shelf) and on rolled heroes. Colours were turned and shifted at random, and half of the pictures mirrored. Minis that are nearly alike never stood on both sides of the test.

**The scripts.** `net.py` is the network, `train.py` trains it, `export.py` writes `weights.json`. They need Python with jax, optax and numpy, and a file `pairs.pkl` with a list of `{id, fam, f, b, pal}`: front and back as arrays of colour numbers (the back mirrored, so that both have the same outline), the palette in OKLab, and a number that near-duplicates share.
