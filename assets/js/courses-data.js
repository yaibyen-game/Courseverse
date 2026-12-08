// ==========================================================================
// Course and lesson data: the single source of truth.
// --------------------------------------------------------------------------
// The dashboard, the lesson pages, and the profile page all read from here.
//
// Adding a lesson: add an object to a course's `lessons` array.
//   id       short, unique, never change it once users have progress
//            (progress is saved by this id)
//   title    shown in the lesson list
//   content  HTML for the lesson body
//
// Progress % is always: completed lessons that still exist / current total.
// So adding or removing lessons later keeps every user's % accurate.
//
// The starter content below comes from the existing site copy and the Muse
// module notes. Replace it with the final lessons whenever you're ready.
// A course with an empty `lessons` array shows as "Coming soon".
// ==========================================================================

export const COURSES = [
  {
    id: 'perspective',
    module: 1,
    title: 'Perspective',
    page: 'perspective.html',
    art: 'perspective',
    summary: 'Horizon lines, vanishing points, and one and two point perspective. The spatial foundation for believable drawings.',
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
        id: 'objects-in-space',
        title: 'Drawing objects in space',
        content: `
          <p>Once boxes feel natural, most objects can be built from them. A chair, a car, or a house starts as a box drawn in correct perspective.</p>
          <p>Check that every receding line converges to the right point. Inconsistent convergence is what makes a scene feel off even when you can't say why.</p>
          <p class="try"><strong>Try this today:</strong> Draw three boxes on the same horizon, then turn one into a simple table.</p>`,
      },
    ],
  },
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
  {
    id: 'basic-strokes',
    module: 3,
    title: 'Basic Strokes',
    page: 'basic-strokes.html',
    art: 'strokes',
    summary: 'Hatching, cross hatching, stippling, and blending. A mark making vocabulary for texture and tone.',
    lessons: [
      {
        id: 'mark-making',
        title: 'Introduction to mark making',
        content: `
          <p>Every illustration is built from a vocabulary of simple marks. Learning to make them consistently, with the right pressure, angle, and flow, gives you the raw material to build anything.</p>
          <p class="try"><strong>Try this today:</strong> Fill a page with as many different marks as you can make with one brush.</p>`,
      },
      {
        id: 'hatching',
        title: 'Hatching',
        content: `
          <p>Hatching uses parallel lines to build tone. The closer the lines, the darker the value.</p>
          <p>Keep spacing even. Uneven spacing is the most common hatching mistake.</p>
          <p class="try"><strong>Try this today:</strong> Make a five step value scale using hatching only.</p>`,
      },
      {
        id: 'cross-hatching',
        title: 'Cross hatching',
        content: `
          <p>Cross hatching layers sets of lines at different angles to deepen shadow and add texture.</p>
          <p class="try"><strong>Try this today:</strong> Shade a cube with one, two, and three layers of hatching on its three faces.</p>`,
      },
      {
        id: 'stippling',
        title: 'Stippling',
        content: `
          <p>Stippling builds value with dots. More dots, placed closer, make darker areas.</p>
          <p class="try"><strong>Try this today:</strong> Shade a sphere using only dots, darkest at the bottom edge.</p>`,
      },
      {
        id: 'blending-curves',
        title: 'Blending and curved strokes',
        content: `
          <p>Blending softens the jump between tones. Use it lightly. Over blending wipes out texture.</p>
          <p>Curved strokes that follow an object's surface, like lines wrapping around a sphere, make form read as three dimensional.</p>
          <p class="try"><strong>Try this today:</strong> Shade a cylinder with strokes that curve around it, then blend only the shadow side.</p>`,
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
