// Eighteen original, child-friendly educational adaptations of Bhagavad Gita themes.
// Static FRONTEND data only. No API, backend, Prisma table or package required.
// These are retellings, not verbatim translations of the scripture.

function chapter(number, title, sanskritTitle, theme, sections, reflectionQuestion, familyActivity, atSea) {
  return { number, title, sanskritTitle, theme, sections, reflectionQuestion, familyActivity, atSea };
}

export const GITA_CHAPTERS = [
  chapter(1, "When Arjuna Put Down His Bow", "Arjuna Vishada Yoga", "It is okay to ask for help", [
    { heading: "Two armies, one worried heart", paragraphs: [
      "On the field of Kurukshetra, Arjuna stood in a chariot beside his friend and guide, Krishna. The sound of conch shells filled the air. Everyone was ready for battle, but Arjuna suddenly saw familiar faces on both sides.",
      "He felt sad, confused, and afraid. What should he do when every choice seemed painful? Even a brave warrior could feel overwhelmed. His hands trembled, and he lowered his bow.",
    ] },
    { heading: "A moment to speak honestly", paragraphs: [
      "Arjuna did not pretend that everything was fine. He told Krishna what was troubling him. He admitted that he could not see the right path clearly.",
      "Krishna listened. Before giving answers, he made space for Arjuna's questions. The story begins not with a perfect hero, but with someone courageous enough to say, 'I need guidance.'",
    ] },
    { heading: "What this means for us", paragraphs: [
      "Some days we feel caught between two difficult choices. A friend may be upset with us, or a new school may feel frightening. Pausing to notice our feelings can help us think more clearly.",
      "Arjuna's first lesson is simple: asking for help is not giving up. Sometimes it is the beginning of wisdom.",
    ] },
  ], "Who is a trusted person you can talk to when a choice feels difficult?", "Draw two thought bubbles: one for a worry and one for a question you could ask a trusted adult.", "When someone at sea feels unsure about a safety decision, speaking up and asking for guidance protects everyone."),

  chapter(2, "What Never Changes?", "Sankhya Yoga", "Steadiness and thoughtful action", [
    { heading: "Krishna begins to teach", paragraphs: [
      "Arjuna wanted a way to understand what mattered most. Krishna spoke about the difference between the changing world around us and the deeper self described in the Gita.",
      "Our feelings, clothes, plans, and circumstances change. A bad afternoon can feel enormous, yet it does not describe everything about who we are.",
    ] },
    { heading: "Do your work with care", paragraphs: [
      "Krishna also teaches Arjuna about action. We can choose our effort, honesty, and attention. We cannot control every result. A seed needs watering, but we cannot command the weather.",
      "Instead of measuring our worth only by winning, we can be proud of doing our part sincerely.",
    ] },
    { heading: "Keep your balance", paragraphs: [
      "A happy surprise is wonderful; a disappointment can hurt. The Gita encourages us to meet both with a steadier mind, without pretending that emotions do not exist.",
      "Steadiness grows with practice: breathe, think, do the next right thing, and try again tomorrow.",
    ] },
  ], "What is one thing you can control today, even if you cannot control the result?", "Choose a small task and praise the care you put into it, not just the finished result.", "On watch, a seafarer can control preparation, attention, and communication, even when sea conditions change."),

  chapter(3, "Doing Your Part", "Karma Yoga", "Helpful action without excuses", [
    { heading: "Every person has a part", paragraphs: [
      "Krishna tells Arjuna that life does not stop while we decide whether a task is easy. People and communities depend on one another.",
      "Think of a family meal. Someone washes vegetables, someone cooks, and someone sets the table. Each action helps the whole family.",
    ] },
    { heading: "Action can be generous", paragraphs: [
      "Helping only to receive praise can make kindness feel like a competition. Karma Yoga invites us to act because the action itself is worthwhile.",
      "We might share our notes with a classmate or tidy a shared space even when nobody is watching.",
    ] },
    { heading: "Start with the next good step", paragraphs: [
      "Responsibility does not mean doing everything alone. It means noticing what is yours to do and completing it carefully.",
      "When a job feels big, begin with a single useful step. One good action can make another easier.",
    ] },
  ], "What helpful action could you do today without being asked?", "Make a family teamwork chart and celebrate each person's contribution.", "Ships depend on teamwork: careful maintenance, clear handovers, and small tasks done properly keep the crew safe."),

  chapter(4, "The Wisdom Behind an Action", "Jnana Karma Sanyasa Yoga", "Learn, ask, and act thoughtfully", [
    { heading: "The value of a good teacher", paragraphs: [
      "Arjuna asks how Krishna's teaching can reach people across time. Krishna explains that wisdom is shared, remembered, and rediscovered.",
      "We learn from people who have practiced with patience. A teacher can show us not just what to do, but why it matters.",
    ] },
    { heading: "Questions make learning stronger", paragraphs: [
      "A child learning to swim may wonder why floating becomes easier when the body relaxes. Asking questions helps the lesson make sense.",
      "Krishna encourages sincere learning. Listening, thinking, and questioning can all be part of respect.",
    ] },
    { heading: "Put understanding into practice", paragraphs: [
      "Knowing that kindness is good is one thing; offering kindness when it is inconvenient is another. Wisdom grows when it changes our actions.",
      "Before you act, ask: Is this helpful? Is it fair? Have I understood the situation?",
    ] },
  ], "What is something you understand better because you asked why?", "Teach someone one small skill and explain the reason behind each step.", "Safety drills make more sense when crew members know not only the steps but the reasons for them."),

  chapter(5, "Helping Without Wanting a Reward", "Karma Sanyasa Yoga", "Let kindness be enough", [
    { heading: "A question about action", paragraphs: [
      "Arjuna wonders whether a person should leave duties behind or do them with a different attitude. Krishna guides him toward responsible action without selfish attachment.",
      "A gardener still weeds and waters. A friend still helps. What changes is the expectation of applause.",
    ] },
    { heading: "An ordinary act of generosity", paragraphs: [
      "Imagine returning a dropped pencil. Nobody thanks you, but the pencil finds its owner. The good action did not become smaller because it was unnoticed.",
      "Helping can leave us peaceful when we do not keep score.",
    ] },
    { heading: "Be kind, and keep boundaries", paragraphs: [
      "Helping generously does not mean ignoring your needs or accepting unfair treatment. Responsible kindness includes honesty and asking adults for help when something is unsafe.",
      "The Gita's lesson invites a light heart, not a heavy burden.",
    ] },
  ], "When did doing something kind make you happy even without a reward?", "Try one anonymous act of kindness and talk about how it felt.", "A sailor who checks a teammate's equipment carefully may never receive praise, but that care matters."),

  chapter(6, "When Your Mind Wanders", "Dhyana Yoga", "Gently bring your attention back", [
    { heading: "The restless mind", paragraphs: [
      "Arjuna tells Krishna that the mind can be difficult to steady. It races from worry to memory to imagination, almost like a gusty wind.",
      "Krishna does not laugh at the difficulty. He teaches that practice and patience help us learn to focus.",
    ] },
    { heading: "A simple practice", paragraphs: [
      "Sit comfortably. Notice your breathing. When a thought pulls you away, you do not need to fight it. Simply notice and come back to the breath.",
      "The return is the practice. Every time you begin again, you are learning.",
    ] },
    { heading: "Balance helps", paragraphs: [
      "The Gita values balance in everyday living. Rest, food, movement, and steady routines all help the mind.",
      "Quiet moments do not make problems disappear. They can give us a little room to respond thoughtfully.",
    ] },
  ], "What helps you settle when your thoughts feel very busy?", "Try a one-minute breathing exercise together, then name three sounds you noticed.", "Before a challenging task at sea, steady breathing can support attention and calm communication."),

  chapter(7, "Seeing Krishna in Everyday Things", "Jnana Vijnana Yoga", "Notice the wonder around you", [
    { heading: "Look around with curiosity", paragraphs: [
      "Krishna invites Arjuna to notice a sacred connection running through life. In the Gita, familiar things such as water and sunlight become reminders of a deeper reality.",
      "We do not need to visit a faraway place to feel wonder. A cool drink, a seed opening, or a kind word can invite gratitude.",
    ] },
    { heading: "Learning with head and heart", paragraphs: [
      "We can study how rain forms and still feel amazed when the first drops touch the ground. Knowledge and wonder can sit together.",
      "Arjuna learns to look beneath the surface instead of rushing past everything ordinary.",
    ] },
    { heading: "Make gratitude visible", paragraphs: [
      "Thank the person who filled your water bottle. Notice how many people helped your food reach the table.",
      "When we pay attention, even an everyday moment can feel meaningful.",
    ] },
  ], "What ordinary thing made you feel grateful this week?", "Create a 'wonder list' of five small things you noticed today.", "A sunrise over the ocean can remind families and seafarers to pause and appreciate what is around them."),

  chapter(8, "Remembering What Lasts", "Akshara Brahma Yoga", "Return to what matters", [
    { heading: "What do we carry with us?", paragraphs: [
      "Arjuna asks Krishna about life, change, and the lasting spiritual reality described in the Gita. Krishna encourages a mind trained to remember what is most important.",
      "We all forget things when days get noisy. A reminder can bring us back to our values.",
    ] },
    { heading: "A small reminder", paragraphs: [
      "Imagine a bracelet that reminds you to be brave or a note on your desk that says 'Be kind.' The object is simple; what matters is the promise behind it.",
      "When you have a difficult moment, remembering a good intention can help guide your next step.",
    ] },
    { heading: "Practice in everyday life", paragraphs: [
      "The Gita encourages steady remembrance, not only when life is easy. We build habits through small repeated choices.",
      "Kindness, courage, and honesty can become things we return to again and again.",
    ] },
  ], "Which value would you like to remember when a day feels difficult?", "Write a short family reminder and place it somewhere everyone can see.", "At sea, familiar checks and routines help people remember the priorities that protect the ship and crew."),

  chapter(9, "A Leaf Offered with Love", "Raja Vidya Raja Guhya Yoga", "The thought behind a gift matters", [
    { heading: "The smallest offering", paragraphs: [
      "Krishna teaches that devotion can be expressed through a simple offering made with sincerity. In the Gita, even a leaf, flower, fruit, or water can carry meaning when given with a loving heart.",
      "A gift does not need to be expensive to be precious.",
    ] },
    { heading: "What makes it special?", paragraphs: [
      "A hand-drawn card takes time and care. A glass of water brought to a tired parent can say, 'I noticed you.'",
      "These gifts are small, but the attention behind them is large.",
    ] },
    { heading: "Offer your best intention", paragraphs: [
      "The Gita invites us to bring sincerity into ordinary actions. Helping, learning, and sharing can become ways of showing care.",
      "The size of the action matters less than the honesty of the heart.",
    ] },
  ], "What is a small gift you could make with care?", "Create a handmade thank-you card for someone who quietly helps your family.", "A short, thoughtful message sent between a ship and home can mean more than an expensive present."),

  chapter(10, "Finding Wonder in the World", "Vibhuti Yoga", "Look for beauty and excellence", [
    { heading: "The world is full of surprises", paragraphs: [
      "Krishna describes examples of greatness and splendor that remind Arjuna of the divine presence celebrated by the Gita.",
      "We can admire the strength of a mountain, the brightness of the sun, or the beauty of a song without needing to own them.",
    ] },
    { heading: "Notice different kinds of greatness", paragraphs: [
      "Some people run fast. Others make space for a lonely friend. One person builds bridges; another listens with extraordinary patience.",
      "Excellence can mean skill, goodness, courage, or kindness.",
    ] },
    { heading: "Let wonder make you humble", paragraphs: [
      "Instead of comparing ourselves with everyone else, we can appreciate what they bring into the world.",
      "A little wonder can turn competition into curiosity: What can I learn from this?",
    ] },
  ], "What kind of greatness do you most admire in someone else?", "Go on a 'wonder walk' and share five things that surprised you.", "The sea offers countless moments of wonder, from clear night skies to the teamwork behind a safe voyage."),

  chapter(11, "The Whole Universe in One Glimpse", "Vishvarupa Darshana Yoga", "Greatness deserves humility", [
    { heading: "Arjuna sees something extraordinary", paragraphs: [
      "Krishna grants Arjuna a vision of a universal form described in the Gita. It is vast, dazzling, and far beyond anything Arjuna has seen before.",
      "Arjuna feels wonder, but also fear. Some experiences are too great to understand all at once.",
    ] },
    { heading: "It is okay to feel small", paragraphs: [
      "Standing beneath a star-filled sky can make us feel tiny. That feeling can be unsettling, but it can also remind us how much there is to learn.",
      "Arjuna responds with humility. He understands that he does not have every answer.",
    ] },
    { heading: "Ask for a familiar view", paragraphs: [
      "When the vision becomes overwhelming, Arjuna asks to see Krishna in a gentler, familiar form. He knows what will help him regain calm.",
      "We, too, may ask for comfort when something feels too big.",
    ] },
  ], "When have you felt amazed and a little nervous at the same time?", "Look at the night sky together and share one question about the universe.", "The scale of the ocean reminds everyone aboard to respect nature and work with care."),

  chapter(12, "What Does Devotion Look Like?", "Bhakti Yoga", "Care shows in how we treat others", [
    { heading: "A question about devotion", paragraphs: [
      "Arjuna asks Krishna about different ways of worship and spiritual focus. Krishna describes qualities associated with a loving and devoted person.",
      "The qualities include kindness, patience, steadiness, and freedom from unnecessary hostility.",
    ] },
    { heading: "Love can be practical", paragraphs: [
      "It is easy to say that we care. The harder part is showing it when someone is upset or a task is inconvenient.",
      "Listening without interrupting, apologizing after a mistake, and helping someone feel included are small actions with great meaning.",
    ] },
    { heading: "Practice a gentle heart", paragraphs: [
      "Being gentle does not mean agreeing with everything. We can be truthful and set boundaries without being cruel.",
      "Devotion, as this chapter presents it, can shape the way we act with the people around us.",
    ] },
  ], "What could you do to make someone feel included today?", "Give each family member a chance to name one kindness they noticed today.", "A respectful crew listens, helps new colleagues, and treats one another with dignity."),

  chapter(13, "The Field and the One Who Knows It", "Kshetra Kshetrajna Vibhaga Yoga", "Know yourself and notice your choices", [
    { heading: "A curious distinction", paragraphs: [
      "Krishna describes the 'field' and the 'knower of the field.' The Gita uses these ideas to explore the body, experience, awareness, and wisdom.",
      "For children, one way to begin thinking about this is to notice that we can observe our own thoughts and feelings.",
    ] },
    { heading: "Name what is happening", paragraphs: [
      "You might say, 'I feel angry,' rather than, 'I am an angry person.' The feeling is real, but it can change.",
      "Noticing a feeling creates a little space to decide what to do next.",
    ] },
    { heading: "Curiosity instead of judgment", paragraphs: [
      "When a friend is quiet, we do not know the whole story. We can ask gently instead of assuming.",
      "Self-awareness can help us become more thoughtful toward ourselves and other people.",
    ] },
  ], "How can noticing a feeling help you choose your next action?", "Draw a weather report for your mood and notice how it changes during the day.", "Recognizing stress or tiredness during a long voyage helps a seafarer speak up before it affects safety."),

  chapter(14, "Three Ways the Mind Can Feel", "Gunatraya Vibhaga Yoga", "Understand energy, restlessness, and dullness", [
    { heading: "Three qualities", paragraphs: [
      "Krishna explains three gunas, or qualities, that shape experience: sattva, rajas, and tamas. They are often described through clarity, activity, and inertia.",
      "Different moments can feel clear and calm, full of restless energy, or heavy and sleepy.",
    ] },
    { heading: "Notice without labeling people", paragraphs: [
      "These qualities are not badges that make one child good and another bad. We all experience changing moods and levels of energy.",
      "A busy afternoon may call for movement. A tired evening may call for sleep. A confusing situation may call for a quiet moment.",
    ] },
    { heading: "Choose what helps", paragraphs: [
      "The Gita encourages awareness and growth. Good food, rest, thoughtful company, and healthy routines may help us feel steadier.",
      "Notice what supports clarity, and be patient when you need to begin again.",
    ] },
  ], "When do you feel clearest, busiest, or sleepiest?", "Make a three-color feelings chart and discuss which activities help at different times.", "Crew fatigue and alertness change during a voyage; noticing them is part of responsible watchkeeping."),

  chapter(15, "The Tree with Roots Above", "Purushottama Yoga", "Remember where you are rooted", [
    { heading: "An upside-down tree", paragraphs: [
      "Krishna describes a striking image: a tree with roots above and branches below. The image invites Arjuna to think beyond what is easy to see.",
      "A real tree needs roots for support. People also have roots: values, relationships, stories, and the care that helped them grow.",
    ] },
    { heading: "Branches change", paragraphs: [
      "We move houses, start new classes, and meet new friends. Life can branch in many directions.",
      "Remembering what matters can help us stay connected even when circumstances change.",
    ] },
    { heading: "Grow with purpose", paragraphs: [
      "A tree grows toward light. We can choose habits that help our kindness, knowledge, and courage grow.",
      "Take care of the roots, and the branches will have a stronger place to begin.",
    ] },
  ], "What people or values help you feel rooted?", "Draw your family tree of values, with one meaningful word on each root.", "A family may be separated by oceans, but shared routines and messages can keep their connection strong."),

  chapter(16, "Which Qualities Will You Grow?", "Daivasura Sampad Vibhaga Yoga", "Practice courage, honesty, and kindness", [
    { heading: "Qualities are choices", paragraphs: [
      "Krishna contrasts qualities that support a wise life with habits that cause harm. Courage, honesty, self-control, and compassion receive special attention.",
      "Nobody practices these perfectly every day. The important question is which qualities we keep trying to grow.",
    ] },
    { heading: "A choice in the playground", paragraphs: [
      "Suppose someone is being excluded from a game. We might stay quiet because it feels easier, or make space for the person to join.",
      "Courage can be as simple as a kind invitation. Honesty can be saying, 'I made a mistake.'",
    ] },
    { heading: "Growth takes repetition", paragraphs: [
      "Just as strong muscles grow through practice, character grows through everyday choices.",
      "When we get something wrong, we can take responsibility, repair harm, and try again.",
    ] },
  ], "Which quality would you like to practice this month?", "Choose one family value and write down three ways to show it.", "Honest reporting and calm courage help crews handle problems early rather than hide them."),

  chapter(17, "What Shapes Our Choices?", "Shraddhatraya Vibhaga Yoga", "Our intentions matter", [
    { heading: "Why we do something", paragraphs: [
      "Krishna speaks about faith, intention, and the qualities behind different kinds of action. Two people can do the same task for very different reasons.",
      "A person may help only for attention, or help because someone truly needs it.",
    ] },
    { heading: "Think about words and actions", paragraphs: [
      "Words can encourage or wound. Food can nourish us. A gift can be generous or used to make someone feel small.",
      "This chapter invites us to look beyond appearances and ask what is guiding our choices.",
    ] },
    { heading: "A short pause", paragraphs: [
      "Before doing something important, ask: Is it true? Is it kind? Is it useful?",
      "Thoughtful intention can help a simple action become a meaningful one.",
    ] },
  ], "What intention would you like to bring to your next task?", "At dinner, share one choice that felt good because of the reason behind it.", "Following a checklist to protect others matters more than simply looking busy or impressive."),

  chapter(18, "Arjuna Finds His Courage", "Moksha Sanyasa Yoga", "Choose thoughtfully and take the next step", [
    { heading: "The conversation comes together", paragraphs: [
      "After listening to Krishna, Arjuna has heard many ideas about action, understanding, devotion, and freedom from selfish attachment.",
      "The difficult situation has not vanished. What has changed is his ability to think and choose with a steadier heart.",
    ] },
    { heading: "Wisdom does not remove every problem", paragraphs: [
      "We sometimes wish for one perfect answer that makes every hard choice simple. The Gita asks us to consider duty, values, and the consequences of our actions.",
      "Arjuna's courage comes from reflection and renewed clarity, not from pretending there is no difficulty.",
    ] },
    { heading: "Begin your own voyage", paragraphs: [
      "You have traveled through eighteen chapters of questions and learning. You do not need to remember every word to carry something important with you.",
      "Ask for help. Do your part. Be kind. Practice attention. Keep learning. Those are good things to take into the next day.",
    ] },
  ], "Which lesson from the eighteen chapters would you like to keep close?", "Make a small 'my voyage of values' card with three promises to yourself.", "A safe voyage is made from many responsible choices, thoughtful conversations, and the courage to act."),
];


// The following three concise passages match the supplied Figma story screenshots.
const FIGMA_STORIES = {
  1: [
    '“Take me between the two armies,” Arjuna asked Krishna.',
    'Krishna stopped the chariot. Arjuna looked across the field and saw his cousins, his old teacher, and people he had known since childhood. His hands began to shake. The bow slipped from his fingers.',
    '“I thought I knew what to do,” he said. “Now I don’t.”',
    'Arjuna sat down in the chariot. For the first time that morning, he stopped trying to look brave and told Krishna how he really felt.',
  ],
  2: [
    'Arjuna looked down at his armour. “Everything changes,” he said. “Even the things I wish would stay the same.”',
    '“Think of the clothes you wore as a child,” said Krishna. “You outgrew them and put on new ones.”',
    '“I can hardly remember fitting into them,” said Arjuna.',
    'Krishna used the image of changing clothes to explain the self. He taught that bodies change, while the deepest self endures. Arjuna sat quietly with that idea. It was bigger than anything he could understand in one morning.',
  ],
  11: [
    '“May I see the form you’ve been telling me about?” Arjuna asked.',
    'Krishna granted him a new way to see. Suddenly, Arjuna saw countless faces and forms within Krishna. The light was so bright he could hardly take it in. He felt wonder first, then fear.',
    '“Please,” he said at last. “Let me see you as I know you.”',
    'Krishna returned to his familiar form. Arjuna looked at his friend again and took a breath. He had seen more than he knew how to put into words.',
  ],
};

// Other chapters retain the previously prepared, original stories and their order.
export const GITA_READER_CHAPTERS = GITA_CHAPTERS.map((item) => ({
  ...item,
  storyParagraphs: FIGMA_STORIES[item.number] || item.sections.flatMap((section) => section.paragraphs),
}));

export function getGitaStory(chapterNumber) {
  return GITA_READER_CHAPTERS.find((item) => item.number === Number(chapterNumber)) || null;
}
