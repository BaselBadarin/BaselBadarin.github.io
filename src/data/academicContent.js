export const ACADEMIC_CONTENT = {
  profile: {
    name: 'Husameddin Badarin',
    arabicName: 'حسام الدين بدارين',
    role: 'PhD student in Mathematics at King Fahd University of Petroleum and Minerals (KFUPM)',
    subtitle: 'MATHEMATICS / SCIENTIFIC COMPUTING',
    portrait: 'portrait.webp',
    portraitAlt: 'Academic portrait of Husameddin Badarin',
    aboutText:
      'My academic interests connect mathematical theory with computational experiments, numerical algorithms and reproducible scientific software.',
    collaboration: [
      'Participated in remote research collaboration with students, including a student at MIT, during 2023–2024.',
      'Interests include numerical algorithms, mathematical modeling, reproducible computation and open-source scientific software.'
    ]
  },

  education: [
    {
      degree: 'PhD in Mathematics — in progress',
      institution: 'King Fahd University of Petroleum and Minerals (KFUPM), Saudi Arabia',
      period: 'August 2025–present',
      detail: 'Academic focus: numerical functional analysis and scientific computing.'
    },
    {
      degree: 'M.Sc. in Applied Mathematics',
      institution: 'Palestine Polytechnic University',
      period: '2020–2024',
      detail: 'Thesis: The Geometry of Planar Polygons in the Euclidean Space.'
    },
    {
      degree: 'B.Sc. in Mathematics',
      institution: 'Bethlehem University',
      period: '2016–2020',
      detail: 'Minor in Computer Information Systems.'
    }
  ],

  research: {
    interests: [
      {
        title: 'Numerical analysis',
        text: 'Nonlinear equations and convergence of iterative methods.'
      },
      {
        title: 'Optimization',
        text: 'Difference-of-convex algorithms and numerical functional analysis.'
      },
      {
        title: 'Differential equations',
        text: 'Galerkin approximations and mathematical modeling.'
      },
      {
        title: 'Stochastic calculus',
        text: 'Brownian motion and computational stochastic methods.'
      }
    ],
    topics: [
      {
        title: 'Nonlinear iterative methods',
        text: 'Newton iterations and convergence diagnostics.'
      },
      {
        title: 'DC optimization',
        text: 'Difference-of-convex models and algorithmic comparisons.'
      },
      {
        title: 'Galerkin approximations',
        text: 'Weak formulations and numerical approximation of differential equations.'
      }
    ],
    topicsDisclaimer: 'These are research interests and computational topics, not claims of published papers.',
    activities: [
      {
        title: 'Swelling Soil Dynamics with Nonlocal Energy Damping',
        text: 'Academic poster presentation on global well-posedness and polynomial decay, based on the work of Cavalcanti, Al-Mahdi and Al-Gharabli (2026). Presented by Husameddin Badarin.',
        image: 'research-poster.jpg',
        imageAlt: 'Presenter with academic poster on swelling soil dynamics'
      },
      {
        title: 'Numerical investigation of stiff nonlinear SEIQRD epidemic models',
        text: 'KFUPM, 2026. Implicit time-stepping schemes, stability analysis and mesh refinement experiments.'
      }
    ],
    publicationsNote: 'No research publications to list at present.'
  },

  openMathLab: {
    title: 'OpenMathLab',
    description:
      'An early-stage open-source Python toolkit for computational mathematics, with numerical examples and mathematical documentation.',
    repoUrl: 'https://github.com/BaselBadarin/OpenMathLab',
    releaseUrl: 'https://github.com/BaselBadarin/OpenMathLab/releases/tag/v0.1.0',
    releaseLabel: 'Initial release v0.1.0',
    license: 'MIT License',
    examplesUrl: 'https://github.com/BaselBadarin/OpenMathLab/tree/main/examples',
    notebooksUrl: 'https://github.com/BaselBadarin/OpenMathLab/tree/main/notebooks'
  },

  teaching: {
    title: 'Teaching & learning resources',
    description:
      'Explore worked computational examples and interactive demonstrations designed to connect mathematical theory with practice.',
    examplesUrl: 'https://github.com/BaselBadarin/OpenMathLab/tree/main/examples',
    notebooksUrl: 'https://github.com/BaselBadarin/OpenMathLab/tree/main/notebooks'
  },

  contact: {
    email: 'hussambadareen100@gmail.com',
    githubUrl: 'https://github.com/BaselBadarin',
    githubLabel: 'GitHub profile'
  }
};

export const PORTAL_CONFIGS = [
  {
    id: 'about',
    label: 'ABOUT',
    icon: 'person',
    kicker: 'MATHEMATICS / SCIENTIFIC COMPUTING',
    subtitle: 'Profile, Philosophy & Collaborations',
    position: [0, 4.65, -0.35],
    tetherStart: [0, 2.35, -0.2],
    accentColor: '#4df0ff'
  },
  {
    id: 'teaching',
    label: 'TEACHING',
    icon: 'cap',
    kicker: 'PEDAGOGY & WORKED EXAMPLES',
    subtitle: 'Interactive Demos, Python & Notebooks',
    position: [-6.85, 2.85, 0.8],
    tetherStart: [-1.75, 1.35, -0.1],
    accentColor: '#7be8ff'
  },
  {
    id: 'mathlab',
    label: 'MATH LAB',
    icon: 'flask',
    kicker: 'INTERACTIVE 3D LABORATORY',
    subtitle: '14 Live Mathematical & PDE Simulations',
    position: [-7.15, -0.35, 1.9],
    tetherStart: [-2.05, 0.0, 0.2],
    accentColor: '#b47cff'
  },
  {
    id: 'education',
    label: 'EDUCATION',
    icon: 'book',
    kicker: 'ACADEMIC BACKGROUND',
    subtitle: 'KFUPM · Palestine Polytechnic · Bethlehem',
    position: [6.85, 2.85, 0.8],
    tetherStart: [1.75, 1.35, -0.1],
    accentColor: '#62d9ff'
  },
  {
    id: 'research',
    label: 'RESEARCH',
    icon: 'chart',
    kicker: 'RESEARCH INTERESTS & ACTIVITIES',
    subtitle: 'PDEs, DC Optimization, SEIQRD & Swelling Soil',
    position: [7.25, 0.35, 1.4],
    tetherStart: [2.05, 0.35, 0.15],
    accentColor: '#ff9fe5'
  },
  {
    id: 'openmathlab',
    label: 'OPENMATHLAB',
    icon: 'code',
    kicker: 'OPEN-SOURCE SCIENTIFIC SOFTWARE',
    subtitle: 'Python Computational Toolkit · v0.1.0',
    position: [6.45, -1.85, 2.3],
    tetherStart: [1.8, -0.75, 0.35],
    accentColor: '#4df0ff'
  },
  {
    id: 'contact',
    label: 'CONTACT',
    icon: 'mail',
    kicker: 'ACADEMIC & OPEN-SOURCE INQUIRIES',
    subtitle: 'Email & GitHub Profile',
    position: [0, -2.05, 5.4],
    tetherStart: [0, -1.75, 1.35],
    accentColor: '#ffce80'
  }
];
