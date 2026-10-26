export type EngineeringAreaId = 'computing' | 'electronics' | 'mechanical' | 'civil' | 'process';
export type AssessmentAnswers = Partial<Record<string, number>>;
export type EngineeringArea = {
  id: EngineeringAreaId;
  name: string;
  description: string;
  activity: string;
  courses: string[];
};
type QuestionBase = { id: string; area: EngineeringAreaId; prompt: string };
export type ReasoningQuestion = QuestionBase & {
  kind: 'reasoning';
  topic: string;
  options: readonly [string, string, string, string];
  correct: number;
  explanation: string;
};
export type InterestQuestion = QuestionBase & { kind: 'interest' };
export type AssessmentQuestion = ReasoningQuestion | InterestQuestion;

// Original starter questions using topics in Annexure I of the CEE prospectus.
// This is a branch exploration tool, not an official KEAM paper or a normed test.
export const assessmentSyllabusSource = 'https://www.cee.kerala.gov.in/keam2026/pdf/Prospectus.pdf#page=91';
export const interestOptions = ['Not for me', 'A little curious', 'Quite interested', 'Very interested'] as const;
export const unsureOption = 'I haven’t learned this yet / not sure';

// Exact course labels from the site's 2025 CEE engineering catalogue. A course
// can belong to multiple areas: hybrid branches should remain visible in both.
export const engineeringAreas: EngineeringArea[] = [
  {
    id: 'computing', name: 'Computing & data',
    description: 'Software, mathematical models, data and intelligent systems.',
    activity: 'Try a beginner coding problem or a small data project, then compare the first-year maths and programming syllabuses.',
    courses: [
      'Computer Science & Engineering', 'Information Technology',
      'Artificial Intelligence and Machine Learning', 'Computer Science & Engineering (Data Science)',
      'Computer Science and Design', 'Computer Science & Engineering (Artificial Intelligence)',
      'Artificial Intelligence and Data Science',
      'Computer Science and Engineering (Artificial Intelligence and Machine Learning)',
      'Computer Science and Business Systems', 'Computer Science and Engineering (Cyber Security)',
      'Artificial Intelligence', 'Computer Science & Engineering and Business Systems',
      'Computer Science & Engineering (Internet of Things & Cyber Security including Block Chain',
      'Computer Science and Engineering (Artificial Intelligence and Data Science)', 'Internet of Things',
    ],
  },
  {
    id: 'electronics', name: 'Electronics & electrical systems',
    description: 'Circuits, power, sensors, communication and connected devices.',
    activity: 'Build a low-voltage circuit in a simulator. Compare power systems, communication, instrumentation and chip-design course content.',
    courses: [
      'Electronics & Communication', 'Electrical & Electronics',
      'Applied Electronics & Instrumentation', 'Electronics Engineering (VLSI Design & Technology)',
      'Cyber Physical Systems', 'Electrical and Computer Engineering', 'Instrumentation & Control Engg.',
      'Electronics & Biomedical Engg', 'Electronics and Computer Science', 'Electronics and Computer Engineering',
      'Bio Medical Engineering', 'Biomedical & Robotic Engineering', 'Electronics & Instrumentation',
      'Internet of Things', 'Mechatronics Engineering', 'Robotics and Automation Engineering',
    ],
  },
  {
    id: 'mechanical', name: 'Machines & manufacturing',
    description: 'Motion, energy, materials, vehicles, production and automation.',
    activity: 'Sketch a mechanism or make a simple CAD model. Compare design, workshop, thermodynamics and manufacturing modules.',
    courses: [
      'Mechanical Engineering', 'Mechatronics Engineering', 'Automobile Engineering', 'Aeronautical Engineering',
      'Industrial Engineering', 'Production Engineering', 'Robotics and Artificial Intelligence',
      'Mechanical (Automobile)', 'Printing Technology', 'Biomedical & Robotic Engineering',
      'Safety & Fire Engineering', 'Metallurgical and Materials Engineering',
      'Robotics and Automation Engineering', 'Naval Arch. & Ship Building Engineering',
      'B.Tech Agricultural Engineering', 'B.Tech. (Agrl. Engg.)',
    ],
  },
  {
    id: 'civil', name: 'Infrastructure & environment',
    description: 'Structures, water, land, public safety and sustainable infrastructure.',
    activity: 'Plan rainwater collection for a building or sketch a safer junction. Explore surveying, structures, fluid mechanics and environmental modules.',
    courses: [
      'Civil Engineering', 'Civil and Environmental Engineering', 'B.Tech Agricultural Engineering',
      'Safety & Fire Engineering', 'B.Tech. (Agrl. Engg.)',
    ],
  },
  {
    id: 'process', name: 'Chemistry, materials & bio-processes',
    description: 'Chemical processes, materials, food production and biological applications.',
    activity: 'Draw a process flow for clean water or food production. Compare chemistry, process calculations and laboratory modules.',
    courses: [
      'Chemical Engineering', 'Bio Technology and Biochemical Engineering', 'Food Technology', 'Dairy Technology',
      'Bio Technology', 'Polymer Engg.', 'Metallurgical and Materials Engineering',
    ],
  },
];

export const assessmentQuestions: AssessmentQuestion[] = [
  {
    id: 'functions', kind: 'reasoning', area: 'computing', topic: 'Mathematics · Functions',
    prompt: 'A model uses f(x) = 2x² + 1. What output does it give when x = 3?',
    options: ['7', '13', '19', '37'], correct: 2,
    explanation: 'Substitute x = 3: 2 × 3² + 1 = 2 × 9 + 1 = 19.',
  },
  {
    id: 'parallel', kind: 'reasoning', area: 'electronics', topic: 'Physics · Current electricity',
    prompt: 'A 6 Ω resistor and a 3 Ω resistor are connected in parallel. What is their equivalent resistance?',
    options: ['9 Ω', '2 Ω', '3 Ω', '4.5 Ω'], correct: 1,
    explanation: 'For parallel resistors, 1/R = 1/6 + 1/3 = 1/2, so R = 2 Ω.',
  },
  {
    id: 'kinetic-energy', kind: 'reasoning', area: 'mechanical', topic: 'Physics · Work and energy',
    prompt: 'A moving object keeps the same mass, but its speed doubles. Its kinetic energy becomes…',
    options: ['Half as much', 'The same', 'Twice as much', 'Four times as much'], correct: 3,
    explanation: 'Kinetic energy is ½mv². Doubling v multiplies v², and therefore the energy, by four.',
  },
  {
    id: 'gradient', kind: 'reasoning', area: 'civil', topic: 'Mathematics · Trigonometry',
    prompt: 'A straight ramp rises 3 m over a horizontal distance of 4 m. If θ is its angle to the horizontal, what is tan θ?',
    options: ['3/4', '4/3', '3/5', '4/5'], correct: 0,
    explanation: 'tan θ is vertical rise divided by horizontal distance: 3/4. The ramp length is not the denominator.',
  },
  {
    id: 'dilution', kind: 'reasoning', area: 'process', topic: 'Chemistry · Solutions',
    prompt: '100 mL of a 0.50 mol/L solution is diluted with water to a final volume of 250 mL. What is the new concentration?',
    options: ['0.05 mol/L', '0.125 mol/L', '0.20 mol/L', '1.25 mol/L'], correct: 2,
    explanation: 'The amount of solute stays constant: C₂ = C₁V₁/V₂ = 0.50 × 100/250 = 0.20 mol/L.',
  },
  {
    id: 'probability', kind: 'reasoning', area: 'computing', topic: 'Mathematics · Probability',
    prompt: 'A box has 12 sensors, of which 3 are faulty. One is selected at random, each equally likely. What is the probability it is faulty?',
    options: ['1/12', '1/4', '1/3', '3/4'], correct: 1,
    explanation: 'There are 3 faulty sensors out of 12 equally likely choices: 3/12 = 1/4.',
  },
  {
    id: 'power', kind: 'reasoning', area: 'electronics', topic: 'Physics · Electrical power',
    prompt: 'An ideal 12 V supply is connected across a 6 Ω resistor. How much power does the resistor dissipate?',
    options: ['2 W', '6 W', '12 W', '24 W'], correct: 3,
    explanation: 'P = V²/R = 12²/6 = 24 W. Equivalently, I = 2 A and P = VI.',
  },
  {
    id: 'acceleration', kind: 'reasoning', area: 'mechanical', topic: 'Physics · Laws of motion',
    prompt: 'A constant net force of 6 N acts on a 2 kg trolley. What is its acceleration?',
    options: ['3 m/s²', '12 m/s²', '0.33 m/s²', '6 m/s²'], correct: 0,
    explanation: 'Newton’s second law gives a = F/m = 6/2 = 3 m/s². The stated force is the net force.',
  },
  {
    id: 'vectors', kind: 'reasoning', area: 'civil', topic: 'Mathematics · Vectors',
    prompt: 'Two forces of 3 N and 4 N act at right angles at the same point. What is the magnitude of their resultant?',
    options: ['1 N', '7 N', '5 N', '12 N'], correct: 2,
    explanation: 'Perpendicular components combine by Pythagoras: √(3² + 4²) = 5 N.',
  },
  {
    id: 'ph', kind: 'reasoning', area: 'process', topic: 'Chemistry · Ionic equilibrium',
    prompt: 'Compared with a solution of pH 5, a solution of pH 3 has a hydrogen-ion concentration that is…',
    options: ['2 times higher', '100 times higher', '100 times lower', 'The same'], correct: 1,
    explanation: 'pH = −log₁₀[H⁺]. A decrease of two pH units means 10² = 100 times the hydrogen-ion concentration.',
  },
  {
    id: 'derivative', kind: 'reasoning', area: 'computing', topic: 'Mathematics · Differentiation',
    prompt: 'A model has C(x) = x² + 4x + 10. What is its instantaneous rate of change, dC/dx, at x = 3?',
    options: ['10', '19', '22', '31'], correct: 0,
    explanation: 'Differentiate to obtain dC/dx = 2x + 4. At x = 3, the rate is 6 + 4 = 10.',
  },
  {
    id: 'capacitance', kind: 'reasoning', area: 'electronics', topic: 'Physics · Electrostatics',
    prompt: 'A capacitor stores a charge of 20 μC at a potential difference of 10 V. What is its capacitance?',
    options: ['0.5 μF', '200 μF', '2 μF', '20 μF'], correct: 2,
    explanation: 'C = Q/V = 20 μC ÷ 10 V = 2 μF.',
  },
  {
    id: 'efficiency', kind: 'reasoning', area: 'mechanical', topic: 'Physics · Thermodynamics',
    prompt: 'A heat engine absorbs 4,000 J of heat and delivers 1,200 J of useful work per cycle. What is its efficiency?',
    options: ['70%', '30%', '3.3%', '120%'], correct: 1,
    explanation: 'Efficiency = useful work / heat absorbed = 1,200/4,000 = 0.30, or 30%.',
  },
  {
    id: 'pressure', kind: 'reasoning', area: 'civil', topic: 'Physics · Properties of fluids',
    prompt: 'What is the pressure due to water alone at a depth of 2 m? Use density = 1,000 kg/m³ and g = 10 m/s²; ignore atmospheric pressure.',
    options: ['200 Pa', '2,000 Pa', '10,000 Pa', '20,000 Pa'], correct: 3,
    explanation: 'The gauge pressure is ρgh = 1,000 × 10 × 2 = 20,000 Pa.',
  },
  {
    id: 'moles', kind: 'reasoning', area: 'process', topic: 'Chemistry · Mole concept',
    prompt: 'A sample contains 5.85 g of sodium chloride. Its molar mass is 58.5 g/mol. How much sodium chloride is present, in moles?',
    options: ['0.10 mol', '1 mol', '10 mol', '0.01 mol'], correct: 0,
    explanation: 'Amount in moles = mass / molar mass = 5.85/58.5 = 0.10 mol.',
  },
  { id: 'coding-interest', kind: 'interest', area: 'computing', prompt: 'How interested would you be in building a small app and finding out why its code does not work?' },
  { id: 'sensors-interest', kind: 'interest', area: 'electronics', prompt: 'How interested would you be in connecting sensors to make a device measure light, temperature or movement?' },
  { id: 'machines-interest', kind: 'interest', area: 'mechanical', prompt: 'How interested would you be in designing a moving mechanism, testing it and improving its performance?' },
  { id: 'structures-interest', kind: 'interest', area: 'civil', prompt: 'How interested would you be in planning how a bridge or building carries loads safely?' },
  { id: 'process-interest', kind: 'interest', area: 'process', prompt: 'How interested would you be in working out how raw materials become safe food, medicines or useful chemicals at factory scale?' },
  { id: 'data-interest', kind: 'interest', area: 'computing', prompt: 'How interested would you be in using data and mathematical models to spot patterns or train a simple AI system?' },
  { id: 'power-interest', kind: 'interest', area: 'electronics', prompt: 'How interested would you be in exploring how electricity is generated, controlled and delivered, or how electronic circuits communicate?' },
  { id: 'manufacturing-interest', kind: 'interest', area: 'mechanical', prompt: 'How interested would you be in choosing materials and manufacturing methods to make an efficient vehicle, machine or robot?' },
  { id: 'water-interest', kind: 'interest', area: 'civil', prompt: 'How interested would you be in designing better drainage, water supply or flood-resilient infrastructure for a town?' },
  { id: 'materials-interest', kind: 'interest', area: 'process', prompt: 'How interested would you be in laboratory work that investigates polymers, biological processes or new materials, then applies the findings to production?' },
];

export function isAssessmentAnswer(question: AssessmentQuestion, value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= (question.kind === 'reasoning' ? 4 : 3);
}

export function answeredQuestionCount(answers: AssessmentAnswers): number {
  return assessmentQuestions.filter(question => isAssessmentAnswer(question, answers[question.id])).length;
}

export function buildAssessmentResult(answers: AssessmentAnswers) {
  if (answeredQuestionCount(answers) !== assessmentQuestions.length) return null;
  const scores = engineeringAreas.map(area => {
    const reasoning = assessmentQuestions.filter((q): q is ReasoningQuestion => q.area === area.id && q.kind === 'reasoning');
    const interests = assessmentQuestions.filter(q => q.area === area.id && q.kind === 'interest');
    return {
      ...area,
      interest: interests.reduce((sum, q) => sum + answers[q.id]!, 0),
      correct: reasoning.filter(q => answers[q.id] === q.correct).length,
      attempted: reasoning.filter(q => answers[q.id] !== 4).length,
    };
  }).sort((a, b) => b.interest - a.interest || b.correct - a.correct);
  const noInterestSignal = scores.every(score => score.interest === 0);
  const balancedInterests = scores.every(score => score.interest === scores[0].interest);
  // Include ties at the third interest score; never manufacture a single winner.
  const recommended = noInterestSignal || balancedInterests ? scores : scores.filter(score => score.interest > 0 && score.interest >= scores[2].interest);
  return {
    scores, recommended, noInterestSignal, balancedInterests,
    correct: scores.reduce((sum, score) => sum + score.correct, 0),
    attempted: scores.reduce((sum, score) => sum + score.attempted, 0),
  };
}
