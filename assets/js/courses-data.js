// ==========================================================================
// Course and lesson data: the single source of truth.
// --------------------------------------------------------------------------
// The dashboard, the lesson pages, and the profile page all read from here.
//
// Adding a lesson: add an object to a course's `lessons` array.
//   id       short, unique, never change it once users have progress
//            (progress is saved by this id)
//   title    shown in the lesson list
//   video    optional: { youtube: 'VIDEO_ID', length: '5:22', credit: '…' }
//            leave youtube empty ('') to show "Video coming soon"
//   content  HTML for the lesson body
//
// Progress % is always: completed lessons that still exist / current total.
// So adding or removing lessons later keeps every user's % accurate.
//
// Lesson text and pictures come from the client's lesson files. The raw
// files, and a manifest of where each one came from, live in lessons/organized
// (kept out of git). Pictures used here are web copies in assets/lessons/.
// A course with an empty `lessons` array shows as "Coming soon".
// ==========================================================================

// ---------- small helpers for lesson pictures ----------
const src = (course, file) => `assets/lessons/${course}/${file}`;

// A self-hosted lesson video: assets/videos/<name>.mp4 with a poster frame <name>.webp
const hosted = (name, length) => ({
  file: `assets/videos/${name}.mp4`, poster: `assets/videos/${name}.webp`, length,
});

/** One picture with an optional caption. */
const fig = (course, file, w, h, alt, caption = '') => `
  <figure class="lesson-figure">
    <img src="${src(course, file)}" width="${w}" height="${h}" alt="${alt}" loading="lazy" decoding="async">
    ${caption ? `<figcaption>${caption}</figcaption>` : ''}
  </figure>`;

/** A practice sheet: shown on the page, and downloadable at full size to draw over. */
const practice = (name, alt) => `
  <figure class="lesson-figure practice-sheet">
    <img src="${src('basic-strokes', `${name}-practice.webp`)}" width="1000" height="706" alt="${alt}" loading="lazy" decoding="async">
    <figcaption><a href="${src('basic-strokes', `${name}-practice.png`)}" download>Download the practice sheet</a> and open it in your drawing app as a bottom layer. Draw on a new layer above it.</figcaption>
  </figure>`;

/** A scoring rubric: rows of [criteria, points]. */
const rubric = (caption, rows) => {
  const total = rows.reduce((sum, [, pts]) => sum + pts, 0);
  return `
  <table class="lesson-table">
    <caption>${caption}</caption>
    <thead><tr><th scope="col">Criteria</th><th scope="col" class="num">Points</th></tr></thead>
    <tbody>${rows.map(([c, pts]) => `<tr><td>${c}</td><td class="num">${pts}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">Total</th><td class="num">${total}</td></tr></tfoot>
  </table>`;
};

/** A row of labelled color chips: [[label, '#hex'], …]. */
const swatches = (label, chips) => `
  <ul class="swatches" aria-label="${label}">
    ${chips.map(([name, hex]) => `<li><span class="chip" style="background:${hex}"></span>${name}</li>`).join('')}
  </ul>`;

export const COURSES = [
  // ------------------------------------------------------------------------
  // Module 1: Getting Started: Free Software
  // ------------------------------------------------------------------------
  {
    id: 'software',
    module: 1,
    title: 'Getting Started: Free Software',
    page: 'software.html',
    art: 'software',
    summary: 'Five free drawing and editing apps, what each one is good at, and a beginner video for each. Pick one and set it up before you start drawing.',
    lessons: [
      {
        id: 'choosing-software',
        title: 'Choosing your drawing app',
        content: `
          <p>You don't need to pay for software to learn digital art. Every app in this module is free, and every technique in this course works in any of them.</p>
          <table class="lesson-table">
            <caption>The five apps at a glance</caption>
            <thead><tr><th scope="col">App</th><th scope="col">Best for</th><th scope="col">Runs on</th></tr></thead>
            <tbody>
              <tr><td>Krita</td><td>Drawing and painting on a computer</td><td>Windows, macOS, Linux</td></tr>
              <tr><td>Sketchbook</td><td>Quick sketching with a clean, simple screen</td><td>Windows, macOS, iPad, iPhone, Android</td></tr>
              <tr><td>Adobe Fresco</td><td>Painting with a touch screen and stylus</td><td>Touch and stylus devices</td></tr>
              <tr><td>GIMP</td><td>Editing photos and finished artwork</td><td>Windows, macOS, Linux</td></tr>
              <tr><td>Inkscape</td><td>Logos, icons and clean vector art</td><td>Windows, macOS, Linux</td></tr>
            </tbody>
          </table>
          <h3>Raster or vector?</h3>
          <p><strong>Raster</strong> apps (Krita, Sketchbook, Fresco, GIMP) paint with pixels, like pencil on paper. They're the natural choice for drawing and shading. <strong>Vector</strong> apps (Inkscape, and Fresco's vector brushes) store shapes as math, so lines stay sharp at any size.</p>
          <p>Some lesson videos in this course use ibisPaint X, another free app for phones and tablets. The techniques are the same in any app.</p>
          <p class="try"><strong>Try this today:</strong> Not sure? Start with Krita on a computer or Sketchbook on a tablet. Install one before the next lesson.</p>`,
      },
      {
        id: 'krita',
        title: 'Krita',
        video: { youtube: '', length: '8:09' },
        content: `
          <p>Krita is a free, open source painting and illustration app made for artists. It's the most complete free option for drawing on a computer.</p>
          <ul>
            <li><strong>Brush engines:</strong> smooth stabilizers for steadier lines, many brush tips, and brush magnetism.</li>
            <li><strong>Layers and masks:</strong> non-destructive editing with layer groups and vector layers.</li>
            <li><strong>Animation:</strong> frame-by-frame 2D animation with a timeline and onion skinning.</li>
            <li><strong>Color management:</strong> HDR painting and color spaces such as RGB and CMYK.</li>
          </ul>
          <p>Official guides: <a href="https://docs.krita.org/en/tutorials.html" rel="noopener">docs.krita.org</a></p>
          <p class="try"><strong>Try this today:</strong> Make a new 2000 × 2000 pixel canvas and draw a page of lines with three different brushes.</p>`,
      },
      {
        id: 'sketchbook',
        title: 'Autodesk Sketchbook',
        video: { youtube: '', length: '5:15' },
        content: `
          <p>Sketchbook (now simply called Sketchbook) is a drawing and painting app built for concept sketching, illustration and animation. Its screen stays out of your way, so it feels close to drawing on paper.</p>
          <ul>
            <li><strong>Customizable brushes:</strong> pencils, markers, airbrushes and paint tools that imitate real ones.</li>
            <li><strong>Layers and blend modes:</strong> build up an illustration in layers.</li>
            <li><strong>Precision tools:</strong> predictive and steady strokes, symmetry, and guides such as French curves and ellipses.</li>
            <li><strong>Everywhere:</strong> Windows and macOS computers, plus iPad, iPhone and Android.</li>
          </ul>
          <p>Official beginner guide: <a href="https://help.sketchbook.com/docs/introduction-to-sketchbook" rel="noopener">help.sketchbook.com</a></p>
          <p class="try"><strong>Try this today:</strong> Turn on steady stroke and draw ten long curves. Then turn it off and compare.</p>`,
      },
      {
        id: 'adobe-fresco',
        title: 'Adobe Fresco',
        video: { youtube: '', length: '18:54' },
        content: `
          <p>Adobe Fresco is a free drawing and painting app built for touch screens and styluses.</p>
          <ul>
            <li><strong>Live brushes:</strong> watercolor and oil paints that blend and react like the real thing.</li>
            <li><strong>Raster and vector:</strong> pixel brushes and scalable vector brushes in one app.</li>
            <li><strong>Animation:</strong> frame-by-frame animation, motion paths and simple motion presets such as bounce or spin.</li>
            <li><strong>No layer limits:</strong> as many layers as you need.</li>
            <li><strong>Works with Adobe apps:</strong> send your work to Photoshop or Illustrator.</li>
          </ul>
          <p>Official tutorials: <a href="https://helpx.adobe.com/fresco/tutorials.html" rel="noopener">helpx.adobe.com/fresco</a></p>
          <p class="try"><strong>Try this today:</strong> Paint three overlapping strokes with a live watercolor brush and watch how they mix.</p>`,
      },
      {
        id: 'gimp',
        title: 'GIMP',
        video: { youtube: '', length: '8:35' },
        content: `
          <p>GIMP (GNU Image Manipulation Program) is a free, open source program for editing images, retouching photos and creating digital artwork. It's a popular free alternative to Adobe Photoshop.</p>
          <ul>
            <li><strong>Cross platform:</strong> Windows, macOS and Linux.</li>
            <li><strong>Tools:</strong> cropping, resizing, photo retouching, painting and layers.</li>
            <li><strong>Extensible:</strong> third-party plug-ins and scripting to automate tasks.</li>
          </ul>
          <p>GIMP is strongest at editing. Many artists draw in another app and use GIMP to crop, adjust colors and export.</p>
          <p>Official tutorials: <a href="https://www.gimp.org/tutorials/" rel="noopener">gimp.org/tutorials</a></p>
          <p class="try"><strong>Try this today:</strong> Open a photo of one of your drawings, crop it, and brighten it so the paper looks white.</p>`,
      },
      {
        id: 'inkscape',
        title: 'Inkscape',
        video: { youtube: '', length: '13:39' },
        content: `
          <p>Inkscape is a free, open source vector graphics editor for illustrations, logos and other designs that need to scale.</p>
          <ul>
            <li><strong>Vector based:</strong> shapes are made of nodes and curves, so they stay sharp at any size.</li>
            <li><strong>SVG native:</strong> saves in Scalable Vector Graphics, a format web pages open directly.</li>
            <li><strong>No cost:</strong> free for personal and commercial work, with no subscription.</li>
            <li><strong>Cross platform:</strong> Windows, macOS and Linux.</li>
          </ul>
          <p>Common uses: logos and icons, digital art and cartoons, diagrams and maps, and files for laser cutters and CNC machines.</p>
          <p>Official guide: <a href="https://inkscape-manuals.readthedocs.io/en/latest/" rel="noopener">Inkscape beginners' guide</a></p>
          <p class="try"><strong>Try this today:</strong> Draw a simple icon from three basic shapes, then zoom in all the way and notice the edges stay sharp.</p>`,
      },
    ],
  },

  // ------------------------------------------------------------------------
  // Module 2: Lines
  // ------------------------------------------------------------------------
  {
    id: 'lines',
    module: 2,
    title: 'Lines',
    page: 'lines.html',
    art: 'lines',
    summary: 'Gesture, contour, and construction lines. Pressure control and the ghosting method for clean, confident strokes.',
    lessons: [
      {
        id: 'types-of-lines',
        title: 'Types of lines',
        content: `
          <p>Three kinds of lines do most of the work in a drawing:</p>
          <ul>
            <li><strong>Gesture lines</strong> capture movement and flow. Drawn fast and loose.</li>
            <li><strong>Contour lines</strong> define the edges and form of a subject.</li>
            <li><strong>Construction lines</strong> are light guides that build structure before the final pass.</li>
          </ul>
          <p class="try"><strong>Try this today:</strong> Draw one object three ways, once with each type of line.</p>`,
      },
      {
        id: 'gesture-contour',
        title: 'Gesture and contour lines',
        content: `
          <p>Start with gesture to find the pose or movement, then refine with contour to describe the shape.</p>
          <p>A common mistake is using many short, scratchy strokes. Aim for single, confident lines even if they aren't perfect.</p>
          <p class="try"><strong>Try this today:</strong> Do ten 30 second gesture drawings, then one slow contour drawing.</p>`,
      },
      {
        id: 'pressure-control',
        title: 'Pressure and stylus control',
        content: `
          <p>On a drawing tablet, pressure controls line weight. Light pressure gives thin lines, firm pressure gives thick ones.</p>
          <p>Grip the stylus loosely. A tight grip makes lines shaky and tires your hand fast.</p>
          <p class="try"><strong>Try this today:</strong> Draw lines that start thin, swell thick in the middle, and taper off again.</p>`,
      },
      {
        id: 'ghosting',
        title: 'The ghosting method',
        content: `
          <p>Before committing, hover your pen along the path you want, two or three times. Then draw it in one smooth stroke.</p>
          <p>Draw from your elbow or shoulder for long lines, not just your wrist.</p>
          <p class="try"><strong>Try this today:</strong> Place pairs of dots across a page and connect each pair with one ghosted line.</p>`,
      },
      {
        id: 'weight-rhythm',
        title: 'Line weight and rhythm',
        content: `
          <p>Thicker lines come forward. Thinner lines recede. Varying weight adds depth without any shading.</p>
          <p>Rhythm is how lines flow into each other across a drawing. Good rhythm leads the eye through the piece.</p>
          <p class="try"><strong>Try this today:</strong> Redraw an old sketch, thickening the lines closest to the viewer.</p>`,
      },
    ],
  },

  // ------------------------------------------------------------------------
  // Module 3: Shapes & Contour Lining
  // ------------------------------------------------------------------------
  {
    id: 'shapes-contour',
    module: 3,
    title: 'Shapes & Contour Lining',
    page: 'shapes-contour.html',
    art: 'shapes',
    summary: 'Break any subject into circles, squares, triangles and ovals, then define it with contour lines and confident line quality.',
    lessons: [
      {
        id: 'what-are-shapes',
        title: 'What are shapes?',
        content: `
          <p>A shape is a flat, two-dimensional area with a recognizable boundary. It has height and width but no real depth. In drawing, shapes are the starting point for objects, figures and whole illustrations.</p>
          <h3>Four things to know about any shape</h3>
          <ul>
            <li><strong>Boundary:</strong> the edge that separates the shape from the space around it.</li>
            <li><strong>Size:</strong> how big or small it is compared with other shapes.</li>
            <li><strong>Position:</strong> where it sits in the drawing.</li>
            <li><strong>Form:</strong> its overall appearance or structure.</li>
          </ul>
          <h3>Why shapes matter</h3>
          <ul>
            <li>They break complicated objects into simpler parts.</li>
            <li>They make proportions easier to get right.</li>
            <li>They give you a guide before you add smaller details.</li>
            <li>They help you organize the parts of an illustration.</li>
          </ul>
          <p class="try"><strong>Try this today:</strong> Look around the room and name the single biggest shape in five objects.</p>`,
      },
      {
        id: 'basic-shapes',
        title: 'The basic shapes',
        content: `
          <p>Five shapes do most of the work when you start a drawing:</p>
          <ul>
            <li><strong>Circle:</strong> round, with no corners or straight edges. A start for heads, fruit, eyes and other round things.</li>
            <li><strong>Square:</strong> four equal sides and four right angles. Good for boxes, windows and evenly proportioned objects.</li>
            <li><strong>Rectangle:</strong> four sides, opposite sides equal, four right angles. Useful for doors, buildings, books and other long objects.</li>
            <li><strong>Triangle:</strong> three sides and three corners. Builds pointed things such as roofs, ears and some leaves.</li>
            <li><strong>Oval:</strong> a stretched, rounded shape with no corners. A guide for eyes, eggs, fruit and animal bodies.</li>
          </ul>
          <p class="try"><strong>Try this today:</strong> Fill a page with each shape ten times, drawing each one in a single stroke.</p>`,
      },
      {
        id: 'geometric-organic',
        title: 'Geometric and organic shapes',
        content: `
          <h3>Geometric shapes</h3>
          <ul>
            <li>Regular and structured, with predictable measurements and proportions.</li>
            <li>Usually have straight edges and corners, or smooth circular boundaries.</li>
            <li>Examples: circles, squares, rectangles and triangles.</li>
          </ul>
          <h3>Organic shapes</h3>
          <ul>
            <li>Irregular and less predictable, with natural curves and uneven edges.</li>
            <li>Can be symmetrical or not, depending on the object.</li>
            <li>Examples: leaves, flowers, clouds, rocks and animals.</li>
          </ul>
          <h3>How they work together</h3>
          <p>Artists use geometric shapes as guides for organic objects. A circle can start an apple. An oval can guide a leaf. A few circles and ovals together can build an animal's body.</p>
          <p class="try"><strong>Try this today:</strong> Draw an apple, a leaf and a bird, starting each one from a geometric shape.</p>`,
      },
      {
        id: 'building-from-shapes',
        title: 'Building objects from shapes',
        video: hosted('shapes-contour/building-from-shapes', '8:07'),
        content: `
          <p>Almost any subject can be built from basic shapes. Find the biggest shape first, add the smaller ones that attach to it, then refine the outline into the real object.</p>
          <p>The video builds a chick from overlapping ovals and a standing figure from simple blocks. The examples below show the same idea on everyday subjects.</p>
          <div class="figure-grid">
            ${fig('shapes-contour', 'example-can.webp', 960, 540, 'A soda can drawn as a cylinder next to a photo of the can.', 'Can: a cylinder.')}
            ${fig('shapes-contour', 'example-strawberry.webp', 960, 540, 'A strawberry drawn as a cone next to a photo of a strawberry.', 'Strawberry: a rounded cone.')}
            ${fig('shapes-contour', 'example-dog.webp', 960, 540, 'A dachshund built from ovals and rectangles next to a photo of the dog.', 'Dog: ovals for the head and body, rectangles for the legs.')}
            ${fig('shapes-contour', 'example-sunflower.webp', 960, 540, 'A flower built from a ring of ovals next to a photo of the flower.', 'Flower: a circle center ringed with ovals.')}
            ${fig('shapes-contour', 'example-man.webp', 960, 540, 'A standing man built from an oval head and block shapes next to a photo of a man.', 'Figure: an oval head, blocks for the body and limbs, small circles at the joints.')}
          </div>
          <p class="try"><strong>Try this today:</strong> Pick a photo of a pet or a piece of fruit and build it from shapes before drawing any outline.</p>`,
      },
      {
        id: 'contour-lines',
        title: 'Understanding contour lines',
        content: `
          <p>Contour lining uses lines to show the visible edges and boundaries of an object. It's how we recognize an object's shape and see how its parts are outlined.</p>
          <h3>What contour lines do</h3>
          <ul>
            <li><strong>Define boundaries:</strong> show where an object begins and ends.</li>
            <li><strong>Describe shape:</strong> show whether edges are straight, curved, rounded or irregular.</li>
            <li><strong>Separate objects:</strong> make one object easy to tell apart from another.</li>
            <li><strong>Show details:</strong> draw visible features such as leaf veins, petals and other inner structures.</li>
          </ul>
          <p>Think of an apple: even without color or shading, its curved outline tells you exactly what it is.</p>
          <p class="try"><strong>Try this today:</strong> Trace the outline of three objects in a photo using one continuous line each.</p>`,
      },
      {
        id: 'line-quality',
        title: 'Line quality and texture',
        content: `
          <p><strong>Line quality</strong> is how a line looks: its thickness, darkness, smoothness and direction. Changing line quality makes some parts of a drawing stand out more than others.</p>
          <p><strong>Line texture</strong> on paper depends on the pencil and the paper: smooth or rough, hard or soft, dark or light. In digital art, texture comes from your brush and from how confidently you draw.</p>
          <p>Compare a shaky line with a zigzag line: the zigzag is deliberate, while the shaky one shows hesitation. Practice drawing each kind on purpose so you control which one appears.</p>
          <p class="try"><strong>Try this today:</strong> Draw one leaf three times with three different brushes and compare the textures.</p>`,
      },
      {
        id: 'shapes-activities',
        title: 'Activities',
        content: `
          <h3>Activity 1: Organic shape exploration</h3>
          <p><strong>Goal:</strong> identify, simplify and construct organic shapes using basic forms.</p>
          <ol>
            <li>Choose three different organic objects, for example fruit, leaves, flowers or shells.</li>
            <li>Look at their overall forms and find the basic shapes you can use as guides.</li>
            <li>Sketch the basic shapes for each object.</li>
            <li>Adjust the shapes until they look like the real objects.</li>
            <li>Finish each drawing with contour lines.</li>
          </ol>
          <p><strong>You'll have:</strong> three studies showing the starting shapes and the finished forms.</p>

          <h3>Activity 2: Contour line interpretation</h3>
          <p><strong>Goal:</strong> see how different contour lines change the look of an illustration.</p>
          <ol>
            <li>Choose one organic subject.</li>
            <li>Draw it three times: once with thin, delicate lines; once with thick, bold lines; once mixing thick and thin.</li>
            <li>Compare the three drawings.</li>
            <li>Write a short note on how each line treatment changes the subject.</li>
          </ol>
          <p><strong>You'll have:</strong> three versions of one illustration and a short written comparison.</p>

          <h3>Activity 3: Organic form illustration</h3>
          <p><strong>Goal:</strong> combine shape construction and contour lining in one detailed illustration.</p>
          <ol>
            <li>Choose one complex organic subject, such as a flower, animal, fruit or plant.</li>
            <li>Study its proportions, overall form and distinctive features.</li>
            <li>Make a first sketch using geometric shapes as guides.</li>
            <li>Refine the sketch until it looks natural.</li>
            <li>Use contour lines for the outer edges and the important inner details.</li>
            <li>Vary your lines to emphasize curves, edges and distinctive features.</li>
          </ol>
          <p><strong>You'll have:</strong> one finished illustration, with the construction sketch kept on its own layer.</p>`,
      },
    ],
  },

  // ------------------------------------------------------------------------
  // Module 4: Perspective
  // ------------------------------------------------------------------------
  {
    id: 'perspective',
    module: 4,
    title: 'Perspective',
    page: 'perspective.html',
    art: 'perspective',
    summary: 'Horizon lines, vanishing points, and one, two and three point perspective. The spatial foundation for believable drawings.',
    lessons: [
      {
        id: 'what-is-perspective',
        title: 'What is perspective?',
        content: `
          <p>Perspective is how you draw flat shapes so they read as three dimensional. It gives a drawing depth, distance, and a sense of where the viewer is standing.</p>
          <p>Without it, even detailed artwork can look flat. With it, a few simple boxes can feel like a real room.</p>
          <p class="try"><strong>Try this today:</strong> Find a hallway or road photo and trace the edges that run away from you. Notice how they lean toward one spot.</p>`,
      },
      {
        id: 'horizon-eye-level',
        title: 'Horizon lines and eye level',
        content: `
          <p>The horizon line is always the viewer's eye level. Raise it and the viewer looks down on the scene. Lower it and they look up.</p>
          <ul>
            <li>Objects above the horizon show their underside.</li>
            <li>Objects below the horizon show their top.</li>
            <li>Ignoring eye level is one of the most common beginner mistakes.</li>
          </ul>
          <p class="try"><strong>Try this today:</strong> Draw the same box three times: above, on, and below a horizon line.</p>`,
      },
      {
        id: 'one-point',
        title: 'One point perspective',
        content: `
          <p>Use one point perspective when an object faces the viewer straight on, like a hallway, a road, or a box seen head on.</p>
          <p>All lines going into the distance meet at a single vanishing point on the horizon. Vertical and horizontal edges stay straight.</p>
          <p class="try"><strong>Try this today:</strong> Draw a simple cube using one vanishing point in the center of your horizon line.</p>`,
      },
      {
        id: 'two-point',
        title: 'Two point perspective',
        content: `
          <p>When an object turns at an angle, its sides recede toward two vanishing points, both sitting on the horizon line.</p>
          <p>Keep the two points far apart. Placing them too close together is what makes boxes look stretched and distorted.</p>
          <p class="try"><strong>Try this today:</strong> Put two points near the edges of your canvas and draw a building corner between them.</p>`,
      },
      {
        id: 'three-point',
        title: 'Three point perspective',
        video: hosted('perspective/three-point', '2:29'),
        content: `
          <p>Three point perspective adds a third vanishing point above or below the horizon. Use it when the viewer looks up at something tall, like a tower, or down from a height.</p>
          <p>Vertical edges no longer stay straight up and down. They lean toward the third point, which gives the drawing a strong sense of height or depth.</p>
          <p>The video sets up each kind of perspective with a <strong>web</strong>: many guide lines drawn out from each vanishing point. Build your boxes along those lines. Move the horizon to the top or bottom of the canvas to change the view, and take the third point away to return to two point perspective.</p>
          <p class="try"><strong>Try this today:</strong> Put two points near the top corners and a third far below the center. Draw the web, then build three tall boxes.</p>`,
      },
      {
        id: 'objects-in-space',
        title: 'Drawing objects in space',
        content: `
          <p>Once boxes feel natural, most objects can be built from them. A chair, a car, or a house starts as a box drawn in correct perspective.</p>
          <p>Check that every receding line converges to the right point. Inconsistent convergence is what makes a scene feel off even when you can't say why.</p>
          <p class="try"><strong>Try this today:</strong> Draw three boxes on the same horizon, then turn one into a simple table.</p>`,
      },
    ],
  },

  // ------------------------------------------------------------------------
  // Module 5: Basic Strokes & Shading
  // ------------------------------------------------------------------------
  {
    id: 'basic-strokes',
    module: 5,
    title: 'Basic Strokes & Shading',
    page: 'basic-strokes.html',
    art: 'strokes',
    summary: 'Hatching, cross hatching, stippling, scumbling, blending and more. A mark making vocabulary for texture and tone.',
    lessons: [
      {
        id: 'mark-making',
        title: 'Introduction to mark making',
        content: `
          <p>Every illustration is built from a vocabulary of simple marks. Learning to make them consistently, with the right pressure, angle, and flow, gives you the raw material to build anything.</p>
          <p>Each lesson in this module shows one shading technique in a short video, with an example and a practice sheet.</p>
          <p class="try"><strong>Try this today:</strong> Fill a page with as many different marks as you can make with one brush.</p>`,
      },
      {
        id: 'hatching',
        title: 'Hatching',
        video: hosted('basic-strokes/hatching', '0:52'),
        content: `
          <p>Hatching uses parallel lines to build tone. The closer the lines, the darker the value.</p>
          ${fig('basic-strokes', 'hatching-guide.webp', 900, 394, 'A character drawn twice: plain on the left, with hatched shadows on the right.')}
          <ol>
            <li>Decide where the light comes from.</li>
            <li>Draw a series of parallel strokes across the parts in shadow.</li>
            <li>Place lines closer together to darken a shadow. Leave wider gaps to lighten it.</li>
          </ol>
          <p>Keep spacing even. Uneven spacing is the most common hatching mistake.</p>
          <h3>Practice</h3>
          <p>Shade part of the window frame with hatching, as in the small example.</p>
          ${practice('hatching', 'Practice sheet: an empty window frame, with a small example of hatching in one corner.')}`,
      },
      {
        id: 'cross-hatching',
        title: 'Cross hatching',
        video: hosted('basic-strokes/cross-hatching', '1:00'),
        content: `
          <p>Cross hatching layers sets of lines at different angles to deepen shadow and add texture.</p>
          <p>Start with one layer of parallel lines. Add a second layer at an angle across the darker areas, and a third only in the deepest shadows.</p>
          <p class="try"><strong>Try this today:</strong> Shade a cube with one, two, and three layers of hatching on its three faces.</p>`,
      },
      {
        id: 'woven-hatching',
        title: 'Woven hatching',
        video: hosted('basic-strokes/woven-hatching', '1:01'),
        content: `
          <p>Woven hatching interlocks small patches of lines, like a basket weave. It adds both tone and a woven texture.</p>
          ${fig('basic-strokes', 'woven-hatching-guide.webp', 900, 282, 'A bowl of ramen drawn twice: line art on the left, with woven hatching in the darker areas on the right.')}
          <ol>
            <li>Draw a small patch of short parallel lines.</li>
            <li>Draw another patch next to it, with lines running the other way.</li>
            <li>Repeat this checkerboard pattern across the mid tones and shadows.</li>
          </ol>
          <h3>Practice</h3>
          <p>Shade the side of the box with woven hatching.</p>
          ${practice('woven-hatching', 'Practice sheet: an empty cube, with a small example of woven hatching.')}`,
      },
      {
        id: 'contour-shading',
        title: 'Contour shading',
        video: hosted('basic-strokes/contour-shading', '0:52'),
        content: `
          <p>Contour shading uses curved strokes that follow an object's surface, like lines wrapping around a ball. The direction of the lines tells the viewer the form is round.</p>
          ${fig('basic-strokes', 'contour-shading-guide.webp', 900, 226, 'Three spheres showing curved lines building up from light to dark on the shadow side.')}
          <ol>
            <li>Draw light curves along the side of the form.</li>
            <li>Gradually layer more curves on the shadow side to add depth and texture.</li>
          </ol>
          <p class="try"><strong>Try this today:</strong> Shade a cylinder with strokes that curve around it, darkest on one side.</p>`,
      },
      {
        id: 'stippling',
        title: 'Stippling',
        video: hosted('basic-strokes/stippling', '1:49'),
        content: `
          <p>Stippling builds value with dots. More dots, placed closer, make darker areas.</p>
          ${fig('basic-strokes', 'stippling-guide.webp', 900, 268, 'A penguin in a jester hat drawn three times with dots, getting darker each time.')}
          <ol>
            <li>Place small dots where the shadows are and along the edges where the shape begins.</li>
            <li>Keep adding dots to build darker values. The shape appears as you go.</li>
            <li>How close the dots are decides the value.</li>
          </ol>
          <h3>Practice</h3>
          <p>Draw the jester penguin using only stippling, with the picture as your reference.</p>
          ${practice('stippling', 'Practice sheet: an empty page with a small reference picture of a penguin in a jester hat.')}`,
      },
      {
        id: 'texture-shading',
        title: 'Texture shading',
        video: hosted('basic-strokes/texture-shading', '1:01'),
        content: `
          <p>Texture shading uses a soft or textured brush to lay down tone, then builds on it so the surface reads as hair, cloth, wood or skin.</p>
          ${fig('basic-strokes', 'texture-shading-guide.webp', 900, 436, 'A character shaded twice: a first light layer on the left, a darker second layer on the right.')}
          <ol>
            <li>Shade the side facing away from the light with a light value first.</li>
            <li>Add another layer, a little darker, to bring out the texture.</li>
          </ol>
          <p class="try"><strong>Try this today:</strong> Draw a plank of wood and shade it with a textured brush, following the grain.</p>`,
      },
      {
        id: 'scumbling',
        title: 'Scumbling',
        video: hosted('basic-strokes/scumbling', '1:17'),
        content: `
          <p>Scumbling builds tone with small, overlapping scribbles. It gives a soft, lively texture that suits fur, foliage and rough surfaces.</p>
          ${fig('basic-strokes', 'scumbling-guide.webp', 900, 246, 'A sphere built up from loose scribbled marks, light to dark.')}
          <ol>
            <li>Start with small scribbled marks to pick up value. You can work light to dark or dark to light.</li>
            <li>Vary the direction of your scribbles for more interest.</li>
            <li>Add more scribbles for darker values, fewer for lighter ones.</li>
          </ol>
          <h3>Practice</h3>
          <p>Draw the bird with scribbled strokes, using the picture as your reference.</p>
          ${practice('scumbling', 'Practice sheet: an empty page with a small reference drawing of a bird.')}`,
      },
      {
        id: 'blending-curves',
        title: 'Blending',
        video: hosted('basic-strokes/blending', '1:01'),
        content: `
          <p>Blending softens the jump between tones. A soft brush at low opacity lets you build a smooth gradient in a few passes.</p>
          <p>Use it lightly. Over blending wipes out texture and can make a drawing look muddy.</p>
          <h3>Practice</h3>
          <p>Blend-shade the pyramid, the sphere and the cube, as in the small example.</p>
          ${practice('blending', 'Practice sheet: a pyramid, a circle and a cube to shade, with a small blended example.')}`,
      },
    ],
  },

  // ------------------------------------------------------------------------
  // Module 6: Light & Shadow
  // ------------------------------------------------------------------------
  {
    id: 'light-shadow',
    module: 6,
    title: 'Light & Shadow',
    page: 'light-shadow.html',
    art: 'light',
    summary: 'How light hits a form: cast shadows, the light and shadow sides, reflected light and tonal values. Ends with a graded final project.',
    lessons: [
      {
        id: 'light-logic',
        title: 'How light behaves',
        video: hosted('light-shadow/light-and-shadow-lecture', '11:57'),
        content: `
          <p>Light, shadow and tone are how you use light and dark values to make a flat drawing look three dimensional. The video is the full recorded lesson for this module.</p>
          <p>Light makes an object look solid by creating different areas: highlights, mid tones and shadows. A single, direct light source makes those areas easier to see. Study simple forms such as spheres, cubes, cones and cylinders first, then apply what you learn to anything.</p>
          ${fig('light-shadow', 'light-axis.webp', 1000, 534, 'Two spheres lit from different angles. Light rays touch each sphere at the edges of a line labelled Axis, and a shadow falls on the ground behind each one.', 'The axis is where the light and shadow sides meet. It turns as the light moves.')}
          <h3>Light logic</h3>
          <p>Light travels in straight lines. The shadows it makes depend on the angle, direction and strength of the light, and on the shape of the object it hits.</p>
          <p class="try"><strong>Try this today:</strong> Put a ball near a desk lamp. Move the lamp around and watch the shadow side turn with it.</p>`,
      },
      {
        id: 'cast-shadow',
        title: 'Cast shadows',
        content: `
          <p>A cast shadow forms when an object blocks light from reaching a surface.</p>
          <ul>
            <li><strong>Hard light</strong> makes shadows with sharp edges. <strong>Soft light</strong> makes blurred edges.</li>
            <li>A cast shadow is darkest right under or next to the object, and gets lighter and softer the farther it reaches.</li>
            <li>Its shape changes with the surface it falls on.</li>
          </ul>
          <h3>Keep your lighting consistent</h3>
          <p>Every shadow in a drawing should match the direction and position of the same light source. Consistent shadows are what make depth convincing, whatever the subject.</p>
          <p class="try"><strong>Try this today:</strong> Draw three objects on a table with one light source, and check every shadow points the same way.</p>`,
      },
      {
        id: 'three-areas',
        title: 'The three areas of a form',
        sketchCheck: 'tone',
        content: `
          <p>Every lit object has three main areas:</p>
          <ol>
            <li><strong>Light side:</strong> the part that receives light. It includes the <em>highlight</em>, the brightest spot, and the <em>halftones</em>, lighter tones that shift gradually toward the shadow.</li>
            <li><strong>Shadow side:</strong> the part that receives less light. It includes the <em>form shadow</em>, its darkest band called the <em>core</em>, and <em>reflected light</em> bouncing back from nearby surfaces.</li>
            <li><strong>Cast shadow:</strong> the shadow the object throws onto a surface. Darkest under the object, lighter and softer farther away.</li>
          </ol>
          <h3>Step by step: shading a sphere</h3>
          <ol class="step-gallery">
            <li>${fig('light-shadow', 'sphere-step-1.webp', 800, 566, 'Step 1: a circle with light direction lines and a diagonal shadow line.', 'Set the light direction and draw the shadow line.')}</li>
            <li>${fig('light-shadow', 'sphere-step-2.webp', 800, 566, 'Step 2: a light tone over the sphere.', 'Lay a light tone over the whole form.')}</li>
            <li>${fig('light-shadow', 'sphere-step-3.webp', 800, 566, 'Step 3: the shadow side darkened below the line.', 'Darken everything on the shadow side.')}</li>
            <li>${fig('light-shadow', 'sphere-step-4.webp', 800, 566, 'Step 4: the highlight shaped on the light side.', 'Shape the highlight and halftones.')}</li>
            <li>${fig('light-shadow', 'sphere-step-5.webp', 800, 566, 'Step 5: the darkest band added along the shadow line.', 'Deepen the core of the form shadow.')}</li>
            <li>${fig('light-shadow', 'sphere-step-6.webp', 800, 566, 'Step 6: a lighter band at the lower edge of the shadow side.', 'Lift out reflected light near the bottom edge.')}</li>
            <li>${fig('light-shadow', 'sphere-step-7.webp', 800, 566, 'Step 7: the finished shaded sphere with its cast shadow, guide lines removed.', 'Remove the guides and soften the edges.')}</li>
          </ol>
          <p class="try"><strong>Try this today:</strong> Shade your own sphere following the seven steps, then check it below.</p>`,
      },
      {
        id: 'light-side',
        title: 'The shadow line and the light side',
        content: `
          <h3>The shadow line</h3>
          <p>The shadow line is the border between the light side and the shadow side. It separates the area getting direct light from the area getting less.</p>
          <p>Keep a clear difference between light and dark values, but blend across the line so the change looks natural. Controlling this line keeps the object's shape and volume believable.</p>
          <h3>The light side</h3>
          <p>The light side receives direct light. Its <strong>highlight</strong> is where light hits the surface most directly, and shows which way the light comes from. Its <strong>halftones</strong> are the gradual steps between the highlight and the shadow side, and they make the form look round.</p>
          <p class="try"><strong>Try this today:</strong> Shade a sphere using only the light side: one highlight and three halftone steps.</p>`,
      },
      {
        id: 'shadow-side',
        title: 'The shadow side and reflected light',
        content: `
          <h3>The shadow side</h3>
          <p>The shadow side gets little or no direct light. It holds the form shadow, which gives the object depth, and the <strong>core</strong>, the darkest band in it.</p>
          <h3>Reflected light</h3>
          <p>Light bounces off nearby surfaces and lightens part of the shadow side. Light-colored or shiny surfaces reflect more; dark surfaces reflect less.</p>
          <p>Keep reflected light darker than anything on the light side. If it gets too bright, the shadow side stops reading as shadow and the form flattens.</p>
          <p class="try"><strong>Try this today:</strong> Shade a sphere sitting on white paper, then the same sphere on black paper. Compare the reflected light.</p>`,
      },
      {
        id: 'tonal-values',
        title: 'Using tonal values',
        content: `
          <p>Tonal values are the steps between light and dark. Practicing with a value scale helps you choose the right shade for each area and keep your lighting consistent.</p>
          <div class="value-scale" role="img" aria-label="A value scale of nine gray steps from white to near black.">
            <span style="background:#ffffff"></span><span style="background:#ececec"></span><span style="background:#d6d6d6"></span>
            <span style="background:#bdbdbd"></span><span style="background:#a3a3a3"></span><span style="background:#888888"></span>
            <span style="background:#6b6b6b"></span><span style="background:#4a4a4a"></span><span style="background:#222222"></span>
          </div>
          <p>Careful use of light, shadow, reflected light and edges is what makes an object look solid.</p>
          <p class="try"><strong>Try this today:</strong> Copy this nine-step scale. Every step should look clearly different from the next.</p>`,
      },
      {
        id: 'tone-it-right',
        title: 'Activity 1: Tone It Right!',
        content: `
          <p><strong>Goal:</strong> create a range of clear tonal values.</p>
          <p><strong>You need:</strong> a pencil, eraser, ruler and paper, or a digital canvas with a pencil brush.</p>
          <ol>
            <li>Draw a strip divided into five equal boxes.</li>
            <li>Shade the boxes from the lightest value to the darkest.</li>
            <li>Make sure each box is clearly different from its neighbors.</li>
            <li>Draw a circle and use your values to show a highlight, halftones and the shadow side.</li>
          </ol>
          ${rubric('Rubric for Activity 1', [
            ['Tonal values arranged correctly from light to dark', 10],
            ['Clear difference between each tonal value', 10],
            ['Highlights and shadows applied correctly to the sphere', 10],
            ['Neatness and completion', 5],
          ])}`,
      },
      {
        id: 'light-shadow-detectives',
        title: 'Activity 2: Light and Shadow Detectives',
        content: `
          <p><strong>Goal:</strong> identify and apply the areas of light and shadow to make a form look three dimensional.</p>
          <p><strong>You need:</strong> a pencil, eraser and paper or a digital canvas, and a reference image of a sphere or simple object.</p>
          <ol>
            <li>Draw your own sphere and choose one direction for the light.</li>
            <li>Shade the sphere for that light, making sure the cast shadow falls the consistent way.</li>
            <li>Label each area of light and shadow on your drawing.</li>
          </ol>
          ${rubric('Rubric for Activity 2', [
            ['Light and shadow areas identified and labelled correctly', 10],
            ['Light direction and cast shadow are consistent', 10],
            ['Tonal values applied and blended well', 10],
            ['The sphere looks three dimensional', 5],
            ['Neatness and completion', 5],
          ])}`,
      },
      {
        id: 'bring-it-to-life',
        title: 'Final project: Bring It to Life!',
        content: `
          <p><strong>Goal:</strong> draw a real or familiar object using highlights, shadows, tonal values, texture and consistent lighting so it looks three dimensional.</p>
          <p><strong>You need:</strong> paper or a digital canvas, a pencil brush, optional color, and a reference object or image.</p>
          ${fig('light-shadow', 'apple-labeled.webp', 700, 560, 'A shaded apple with labels for the light source, highlight, mid tone, form shadow, reflected light and cast shadow.', 'Every area of light and shadow on one object.')}
          <ol>
            <li><strong>Choose a subject:</strong> an apple, a mug, a ball, a bottle or another simple object.</li>
            <li><strong>Find the light:</strong> decide where it comes from and which parts of the object it hits.</li>
            <li><strong>Draw the basic form:</strong> sketch the outline and proportions.</li>
            <li><strong>Apply tonal values:</strong> add the highlight, halftones, shadow side, form shadow core and reflected light where they belong.</li>
            <li><strong>Add the cast shadow:</strong> make it follow the direction of the light.</li>
            <li><strong>Add texture and color</strong> if they suit the object's surface.</li>
            <li><strong>Finish:</strong> refine the transitions and edges, keeping the lighting consistent.</li>
          </ol>
          ${rubric('Rubric for the final project', [
            ['Accurate form and proportions', 15],
            ['Highlights, halftones and shadows applied correctly', 25],
            ['Consistent light direction and cast shadow', 20],
            ['Tonal values used well to create depth', 20],
            ['Suitable texture and color', 10],
            ['Neatness, craftsmanship and completion', 10],
          ])}`,
      },
    ],
  },

  // ------------------------------------------------------------------------
  // Module 7: Color Theory
  // ------------------------------------------------------------------------
  {
    id: 'color-theory',
    module: 7,
    title: 'Color Theory',
    page: 'color-theory.html',
    art: 'color',
    summary: 'Mixing primary, secondary and tertiary colors, the properties of color, and simple color harmonies.',
    lessons: [
      {
        id: 'color-mixing',
        title: 'Primary, secondary and tertiary colors',
        video: hosted('color-theory/color-mixing', '5:22'),
        content: `
          <h3>Primary colors</h3>
          <p>Red, yellow and blue. You can't mix them from other colors, and every other color on the wheel comes from them.</p>
          ${swatches('Primary colors', [['Red', '#d62828'], ['Yellow', '#f2c12e'], ['Blue', '#1d4fbf']])}
          <h3>Secondary colors</h3>
          <p>Mix two primaries: red and yellow make orange, yellow and blue make green, blue and red make purple.</p>
          ${swatches('Secondary colors', [['Orange', '#ee7d1f'], ['Green', '#3a9a46'], ['Purple', '#7b3fa0']])}
          <h3>Tertiary colors</h3>
          <p>Mix a primary with the secondary next to it: for example red and orange make red-orange.</p>
          ${swatches('Tertiary colors', [['Red-orange', '#e6531f'], ['Yellow-orange', '#f5a623'], ['Yellow-green', '#9cc23a'], ['Blue-green', '#1f8f8a'], ['Blue-violet', '#4a3fb0'], ['Red-violet', '#b02e6e']])}
          <p class="try"><strong>Try this today:</strong> Color a simple character using only primaries, then again using only secondaries.</p>`,
      },
      {
        id: 'color-properties',
        title: 'Hue, value and saturation',
        video: hosted('color-theory/color-properties', '6:21'),
        content: `
          <ul>
            <li><strong>Hue</strong> is the color itself. If a character's hair is red, red is its hue.</li>
            <li><strong>Value</strong> is how light or dark the color is:
              <ul>
                <li><strong>Tint:</strong> hue plus white. Use it on the lit side.</li>
                <li><strong>Shade:</strong> hue plus black. Use it for shadows.</li>
                <li><strong>Tone:</strong> hue plus gray. Softer and quieter.</li>
              </ul>
            </li>
            <li><strong>Saturation</strong> is how strong or dull the color is. High saturation is vivid; low saturation is muted.</li>
            <li><strong>Temperature:</strong> warm colors (reds, oranges, yellows) feel bright and close; cool colors (blues, greens, purples) feel calm and distant. The same drawing in a warm or cool palette changes its whole mood.</li>
          </ul>
          ${swatches('Tints, the hue, shades and a tone of red', [['Tint', '#f2a9a7'], ['Tint', '#e46e6a'], ['Hue', '#d0312d'], ['Shade', '#8f1f1c'], ['Shade', '#4f100e'], ['Tone', '#b06b69']])}
          <p class="try"><strong>Try this today:</strong> Color the same character twice: once in warm colors, once in cool colors.</p>`,
      },
      {
        id: 'color-harmony',
        title: 'Color harmony',
        video: hosted('color-theory/color-harmony', '3:34'),
        content: `
          <p>A color harmony, or scheme, is a set of colors chosen by their place on the color wheel. Four simple ones:</p>
          <h3>Monochromatic</h3>
          <p>Different tints, shades and values of a single hue.</p>
          ${swatches('Monochromatic blues', [['Shade', '#1d3557'], ['Hue', '#2f5e96'], ['Tint', '#5b8bc4'], ['Tint', '#a8c5e8']])}
          <h3>Analogous</h3>
          <p>Colors right next to each other on the wheel.</p>
          ${swatches('Analogous colors', [['Orange', '#ee7d1f'], ['Yellow-orange', '#f5a623'], ['Yellow', '#f2c12e']])}
          <h3>Complementary</h3>
          <p>Colors directly opposite each other on the wheel. They make each other stand out.</p>
          ${swatches('Complementary colors', [['Blue', '#1d4fbf'], ['Orange', '#ee7d1f']])}
          <h3>Triadic</h3>
          <p>Three colors evenly spaced around the wheel.</p>
          ${swatches('Triadic colors', [['Red', '#d62828'], ['Yellow', '#f2c12e'], ['Blue', '#1d4fbf']])}
          <p class="try"><strong>Try this today:</strong> Pick one scheme and color a small drawing using only its colors.</p>`,
      },
    ],
  },
];

export function getCourse(id) {
  return COURSES.find((c) => c.id === id) || null;
}

/** Turns a raw progress map { courseId: [lessonIds] } into accurate numbers. */
export function courseStats(course, progress) {
  const ids = new Set(course.lessons.map((l) => l.id));
  const raw = progress && progress[course.id];
  const done = (Array.isArray(raw) ? raw : []).filter((id) => ids.has(id));
  const total = course.lessons.length;
  const pct = total ? Math.round((done.length / total) * 100) : 0;
  let status = 'not-started';
  if (!total) status = 'soon';
  else if (done.length === total) status = 'completed';
  else if (done.length > 0) status = 'in-progress';
  const next = course.lessons.find((l) => !done.includes(l.id)) || null;
  return { done, doneCount: done.length, total, pct, status, next };
}

export const STATUS_LABEL = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  completed: 'Completed',
  soon: 'Coming soon',
};
