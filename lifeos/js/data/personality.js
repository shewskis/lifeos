// personality.js (data) — item pool, norms and texts for the Personality module (js/modules/personality.js).
// Statements: International Personality Item Pool (ipip.ori.org), public domain. Descriptions and questions: written for LifeOS.

// The standard IPIP response scale.
export const SCALE = [
  { value: 1, label: 'Very inaccurate' },
  { value: 2, label: 'Moderately inaccurate' },
  { value: 3, label: 'Neither accurate nor inaccurate' },
  { value: 4, label: 'Moderately accurate' },
  { value: 5, label: 'Very accurate' },
];

// The five domains: what each is about and what a high, average or low score means.
export const DOMAINS = {
  "O": {
    "name": "Openness",
    "tagline": "How hungry you are for new ideas, art, feelings and experiences",
    "high": "You light up around new ideas, art and unfamiliar places, and you love asking why things are the way they are. You adapt easily and spot connections others miss. The flip side: routine can feel stifling, and with so many interests, some projects may never get finished.",
    "average": "You enjoy fresh ideas and experiences in measured doses, but you also value what is familiar and proven. A new book, trip or way of thinking can absorb you, and then you're happy to return to your usual ways. You try new things when there's a good reason to.",
    "low": "You trust experience over theory and like ideas you can actually use. You know what you enjoy, stay grounded while others chase every trend, and keep life refreshingly simple. The trade-off: you might pass up experiences or ideas that would have surprised you in a good way."
  },
  "C": {
    "name": "Conscientiousness",
    "tagline": "How you organize yourself, keep your word and pursue your goals",
    "high": "You plan ahead, follow through and like doing things properly. People rely on you because you keep your word and finish what you start. The cost: you can be hard on yourself, struggle to switch off, and feel uneasy when plans change or others cut corners.",
    "average": "You can be organized and focused when something matters to you, and more relaxed about the rest. You usually meet your commitments, if not always early, and you balance planning with spontaneity. Some corners of your life are neatly arranged; others run on the fly.",
    "low": "You like to keep things loose and flexible, following the moment rather than a strict plan. You adapt fast and are rarely rattled by mess or last-minute changes. The flip side: deadlines, routines and long projects can slip unless something outside you keeps them on track."
  },
  "E": {
    "name": "Extraversion",
    "tagline": "Where you get your energy: from people and action, or quiet time",
    "high": "You draw energy from people, activity and a lively atmosphere. You speak up readily, like being where the action is and sweep others along with your enthusiasm. The trade-off: too much quiet leaves you restless, and you may fill silences before others have their say.",
    "average": "You enjoy company and can be lively in the right setting, but you also need time alone to recharge. You can lead or follow as the situation calls for. People who meet you at a party and people who meet you at home might describe you quite differently.",
    "low": "You prefer calm settings, smaller groups and time to think before you speak. You're comfortable in your own company and tend to listen more than you talk. The flip side: busy social events can drain you, and others may mistake your quietness for distance."
  },
  "A": {
    "name": "Agreeableness",
    "tagline": "How you weigh other people's needs and feelings against your own",
    "high": "You're kind, generous with your time and quick to assume the best in people. You'd rather find common ground than win an argument, and others feel safe around you. The cost: you may dodge hard conversations, struggle to say no, or let people take advantage of your goodwill.",
    "average": "You're generally kind and cooperative, but you'll push back when something matters to you. You trust people once they've earned it and can be both gentle and firm. You weigh other people's feelings without losing sight of your own needs.",
    "low": "You're direct, independent-minded and hard to sway once you've made up your mind. You stand up for yourself, speak plainly and can make tough calls others shy away from. The trade-off: you may come across as blunt or competitive, and closeness can take longer to build."
  },
  "N": {
    "name": "Neuroticism",
    "tagline": "How strongly you react to stress, worry and difficult emotions",
    "high": "You feel things intensely, especially stress, worry and disappointment. Your inner alarm picks up risks and problems early, and you rarely take important things lightly. The flip side: setbacks can hit hard and linger, and it may take you longer to settle after a tough day.",
    "average": "You handle most everyday stress well, though a long run of pressure can still unsettle you. You notice your worries without being ruled by them, and your mood usually recovers fairly quickly. Certain situations simply get to you more than others.",
    "low": "You stay calm under pressure and bounce back quickly from setbacks. Worry rarely takes hold, and others may lean on your steady mood in a crisis. The trade-off: you might underestimate real risks, or seem unbothered when someone close needs you to share their concern."
  }
};

// Facet names (IPIP-NEO labels, Johnson 2014). Code = domain letter + facet number.
export const FACETS = {
  N1: 'Anxiety',
  N2: 'Anger',
  N3: 'Depression',
  N4: 'Self-Consciousness',
  N5: 'Immoderation',
  N6: 'Vulnerability',
  E1: 'Friendliness',
  E2: 'Gregariousness',
  E3: 'Assertiveness',
  E4: 'Activity Level',
  E5: 'Excitement-Seeking',
  E6: 'Cheerfulness',
  O1: 'Imagination',
  O2: 'Artistic Interests',
  O3: 'Emotionality',
  O4: 'Adventurousness',
  O5: 'Intellect',
  O6: 'Liberalism',
  A1: 'Trust',
  A2: 'Morality',
  A3: 'Altruism',
  A4: 'Cooperation',
  A5: 'Modesty',
  A6: 'Sympathy',
  C1: 'Self-Efficacy',
  C2: 'Orderliness',
  C3: 'Dutifulness',
  C4: 'Achievement-Striving',
  C5: 'Self-Discipline',
  C6: 'Cautiousness',
};

// The IPIP-NEO-300 item pool (Goldberg's 300-item IPIP version of the NEO-PI-R facets, ipip.ori.org; public domain).
// [id, facet, key (1 = scored as answered, -1 = reverse-scored), text, position in the IPIP-NEO-120 (Johnson 2014), 0 = not in the 120]
// Text is verbatim from the IPIP key; the 120-item test keeps Johnson's wording ("right and wrong" in O6b).
export const ITEMS = [
  ['N1a', 'N1',  1, "Worry about things", 1],
  ['N1b', 'N1',  1, "Fear for the worst", 31],
  ['N1c', 'N1',  1, "Am afraid of many things", 61],
  ['N1d', 'N1',  1, "Get stressed out easily", 91],
  ['N1e', 'N1',  1, "Get caught up in my problems", 0],
  ['N1f', 'N1', -1, "Am not easily bothered by things", 0],
  ['N1g', 'N1', -1, "Am relaxed most of the time", 0],
  ['N1h', 'N1', -1, "Am not easily disturbed by events", 0],
  ['N1i', 'N1', -1, "Don't worry about things that have already happened", 0],
  ['N1j', 'N1', -1, "Adapt easily to new situations", 0],
  ['N2a', 'N2',  1, "Get angry easily", 6],
  ['N2b', 'N2',  1, "Get irritated easily", 36],
  ['N2c', 'N2',  1, "Get upset easily", 0],
  ['N2d', 'N2',  1, "Am often in a bad mood", 0],
  ['N2e', 'N2',  1, "Lose my temper", 66],
  ['N2f', 'N2', -1, "Rarely get irritated", 0],
  ['N2g', 'N2', -1, "Seldom get mad", 0],
  ['N2h', 'N2', -1, "Am not easily annoyed", 96],
  ['N2i', 'N2', -1, "Keep my cool", 0],
  ['N2j', 'N2', -1, "Rarely complain", 0],
  ['N3a', 'N3',  1, "Often feel blue", 11],
  ['N3b', 'N3',  1, "Dislike myself", 41],
  ['N3c', 'N3',  1, "Am often down in the dumps", 71],
  ['N3d', 'N3',  1, "Have a low opinion of myself", 0],
  ['N3e', 'N3',  1, "Have frequent mood swings", 0],
  ['N3f', 'N3',  1, "Feel desperate", 0],
  ['N3g', 'N3',  1, "Feel that my life lacks direction", 0],
  ['N3h', 'N3', -1, "Seldom feel blue", 0],
  ['N3i', 'N3', -1, "Feel comfortable with myself", 101],
  ['N3j', 'N3', -1, "Am very pleased with myself", 0],
  ['N4a', 'N4',  1, "Am easily intimidated", 0],
  ['N4b', 'N4',  1, "Am afraid that I will do the wrong thing", 0],
  ['N4c', 'N4',  1, "Find it difficult to approach others", 16],
  ['N4d', 'N4',  1, "Am afraid to draw attention to myself", 46],
  ['N4e', 'N4',  1, "Only feel comfortable with friends", 76],
  ['N4f', 'N4',  1, "Stumble over my words", 0],
  ['N4g', 'N4', -1, "Am not embarrassed easily", 0],
  ['N4h', 'N4', -1, "Am comfortable in unfamiliar situations", 0],
  ['N4i', 'N4', -1, "Am not bothered by difficult social situations", 106],
  ['N4j', 'N4', -1, "Am able to stand up for myself", 0],
  ['N5a', 'N5',  1, "Often eat too much", 0],
  ['N5b', 'N5',  1, "Don't know why I do some of the things I do", 0],
  ['N5c', 'N5',  1, "Do things I later regret", 0],
  ['N5d', 'N5',  1, "Go on binges", 21],
  ['N5e', 'N5',  1, "Love to eat", 0],
  ['N5f', 'N5', -1, "Rarely overindulge", 51],
  ['N5g', 'N5', -1, "Easily resist temptations", 81],
  ['N5h', 'N5', -1, "Am able to control my cravings", 111],
  ['N5i', 'N5', -1, "Never spend more than I can afford", 0],
  ['N5j', 'N5', -1, "Never splurge", 0],
  ['N6a', 'N6',  1, "Panic easily", 26],
  ['N6b', 'N6',  1, "Become overwhelmed by events", 56],
  ['N6c', 'N6',  1, "Feel that I'm unable to deal with things", 86],
  ['N6d', 'N6',  1, "Can't make up my mind", 0],
  ['N6e', 'N6',  1, "Get overwhelmed by emotions", 0],
  ['N6f', 'N6', -1, "Remain calm under pressure", 116],
  ['N6g', 'N6', -1, "Can handle complex problems", 0],
  ['N6h', 'N6', -1, "Know how to cope", 0],
  ['N6i', 'N6', -1, "Readily overcome setbacks", 0],
  ['N6j', 'N6', -1, "Am calm even in tense situations", 0],
  ['E1a', 'E1',  1, "Make friends easily", 2],
  ['E1b', 'E1',  1, "Warm up quickly to others", 0],
  ['E1c', 'E1',  1, "Feel comfortable around people", 32],
  ['E1d', 'E1',  1, "Act comfortably with others", 0],
  ['E1e', 'E1',  1, "Cheer people up", 0],
  ['E1f', 'E1', -1, "Am hard to get to know", 0],
  ['E1g', 'E1', -1, "Often feel uncomfortable around others", 0],
  ['E1h', 'E1', -1, "Avoid contacts with others", 62],
  ['E1i', 'E1', -1, "Am not really interested in others", 0],
  ['E1j', 'E1', -1, "Keep others at a distance", 92],
  ['E2a', 'E2',  1, "Love large parties", 7],
  ['E2b', 'E2',  1, "Talk to a lot of different people at parties", 37],
  ['E2c', 'E2',  1, "Enjoy being part of a group", 0],
  ['E2d', 'E2',  1, "Involve others in what I am doing", 0],
  ['E2e', 'E2',  1, "Love surprise parties", 0],
  ['E2f', 'E2', -1, "Prefer to be alone", 67],
  ['E2g', 'E2', -1, "Want to be left alone", 0],
  ['E2h', 'E2', -1, "Don't like crowded events", 0],
  ['E2i', 'E2', -1, "Avoid crowds", 97],
  ['E2j', 'E2', -1, "Seek quiet", 0],
  ['E3a', 'E3',  1, "Take charge", 12],
  ['E3b', 'E3',  1, "Try to lead others", 42],
  ['E3c', 'E3',  1, "Can talk others into doing things", 0],
  ['E3d', 'E3',  1, "Seek to influence others", 0],
  ['E3e', 'E3',  1, "Take control of things", 72],
  ['E3f', 'E3', -1, "Wait for others to lead the way", 102],
  ['E3g', 'E3', -1, "Keep in the background", 0],
  ['E3h', 'E3', -1, "Have little to say", 0],
  ['E3i', 'E3', -1, "Don't like to draw attention to myself", 0],
  ['E3j', 'E3', -1, "Hold back my opinions", 0],
  ['E4a', 'E4',  1, "Am always busy", 17],
  ['E4b', 'E4',  1, "Am always on the go", 47],
  ['E4c', 'E4',  1, "Do a lot in my spare time", 77],
  ['E4d', 'E4',  1, "Can manage many things at the same time", 0],
  ['E4e', 'E4',  1, "React quickly", 0],
  ['E4f', 'E4', -1, "Like to take it easy", 107],
  ['E4g', 'E4', -1, "Like to take my time", 0],
  ['E4h', 'E4', -1, "Like a leisurely lifestyle", 0],
  ['E4i', 'E4', -1, "Let things proceed at their own pace", 0],
  ['E4j', 'E4', -1, "React slowly", 0],
  ['E5a', 'E5',  1, "Love excitement", 22],
  ['E5b', 'E5',  1, "Seek adventure", 52],
  ['E5c', 'E5',  1, "Love action", 0],
  ['E5d', 'E5',  1, "Enjoy being part of a loud crowd", 0],
  ['E5e', 'E5',  1, "Enjoy being reckless", 82],
  ['E5f', 'E5',  1, "Act wild and crazy", 112],
  ['E5g', 'E5',  1, "Willing to try anything once", 0],
  ['E5h', 'E5',  1, "Seek danger", 0],
  ['E5i', 'E5', -1, "Would never go hang gliding or bungee jumping", 0],
  ['E5j', 'E5', -1, "Dislike loud music", 0],
  ['E6a', 'E6',  1, "Radiate joy", 27],
  ['E6b', 'E6',  1, "Have a lot of fun", 57],
  ['E6c', 'E6',  1, "Express childlike joy", 0],
  ['E6d', 'E6',  1, "Laugh my way through life", 0],
  ['E6e', 'E6',  1, "Love life", 87],
  ['E6f', 'E6',  1, "Look at the bright side of life", 117],
  ['E6g', 'E6',  1, "Laugh aloud", 0],
  ['E6h', 'E6',  1, "Amuse my friends", 0],
  ['E6i', 'E6', -1, "Am not easily amused", 0],
  ['E6j', 'E6', -1, "Seldom joke around", 0],
  ['O1a', 'O1',  1, "Have a vivid imagination", 3],
  ['O1b', 'O1',  1, "Enjoy wild flights of fantasy", 33],
  ['O1c', 'O1',  1, "Love to daydream", 63],
  ['O1d', 'O1',  1, "Like to get lost in thought", 93],
  ['O1e', 'O1',  1, "Indulge in my fantasies", 0],
  ['O1f', 'O1',  1, "Spend time reflecting on things", 0],
  ['O1g', 'O1', -1, "Seldom daydream", 0],
  ['O1h', 'O1', -1, "Do not have a good imagination", 0],
  ['O1i', 'O1', -1, "Seldom get lost in thought", 0],
  ['O1j', 'O1', -1, "Have difficulty imagining things", 0],
  ['O2a', 'O2',  1, "Believe in the importance of art", 8],
  ['O2b', 'O2',  1, "Like music", 0],
  ['O2c', 'O2',  1, "See beauty in things that others might not notice", 38],
  ['O2d', 'O2',  1, "Love flowers", 0],
  ['O2e', 'O2',  1, "Enjoy the beauty of nature", 0],
  ['O2f', 'O2', -1, "Do not like art", 0],
  ['O2g', 'O2', -1, "Do not like poetry", 68],
  ['O2h', 'O2', -1, "Do not enjoy going to art museums", 98],
  ['O2i', 'O2', -1, "Do not like concerts", 0],
  ['O2j', 'O2', -1, "Do not enjoy watching dance performances", 0],
  ['O3a', 'O3',  1, "Experience my emotions intensely", 13],
  ['O3b', 'O3',  1, "Feel others' emotions", 43],
  ['O3c', 'O3',  1, "Am passionate about causes", 0],
  ['O3d', 'O3',  1, "Enjoy examining myself and my life", 0],
  ['O3e', 'O3',  1, "Try to understand myself", 0],
  ['O3f', 'O3', -1, "Seldom get emotional", 0],
  ['O3g', 'O3', -1, "Am not easily affected by my emotions", 0],
  ['O3h', 'O3', -1, "Rarely notice my emotional reactions", 73],
  ['O3i', 'O3', -1, "Experience very few emotional highs and lows", 0],
  ['O3j', 'O3', -1, "Don't understand people who get emotional", 103],
  ['O4a', 'O4',  1, "Prefer variety to routine", 18],
  ['O4b', 'O4',  1, "Like to visit new places", 0],
  ['O4c', 'O4',  1, "Interested in many things", 0],
  ['O4d', 'O4',  1, "Like to begin new things", 0],
  ['O4e', 'O4', -1, "Prefer to stick with things that I know", 48],
  ['O4f', 'O4', -1, "Dislike changes", 78],
  ['O4g', 'O4', -1, "Don't like the idea of change", 0],
  ['O4h', 'O4', -1, "Am a creature of habit", 0],
  ['O4i', 'O4', -1, "Dislike new foods", 0],
  ['O4j', 'O4', -1, "Am attached to conventional ways", 108],
  ['O5a', 'O5',  1, "Like to solve complex problems", 0],
  ['O5b', 'O5',  1, "Love to read challenging material", 23],
  ['O5c', 'O5',  1, "Have a rich vocabulary", 0],
  ['O5d', 'O5',  1, "Can handle a lot of information", 0],
  ['O5e', 'O5',  1, "Enjoy thinking about things", 0],
  ['O5f', 'O5', -1, "Am not interested in abstract ideas", 0],
  ['O5g', 'O5', -1, "Avoid philosophical discussions", 53],
  ['O5h', 'O5', -1, "Have difficulty understanding abstract ideas", 83],
  ['O5i', 'O5', -1, "Am not interested in theoretical discussions", 113],
  ['O5j', 'O5', -1, "Avoid difficult reading material", 0],
  ['O6a', 'O6',  1, "Tend to vote for liberal political candidates", 28],
  ['O6b', 'O6',  1, "Believe that there is no absolute right and wrong", 58],
  ['O6c', 'O6',  1, "Believe that criminals should receive help rather than punishment", 0],
  ['O6d', 'O6', -1, "Believe in one true religion", 0],
  ['O6e', 'O6', -1, "Tend to vote for conservative political candidates", 88],
  ['O6f', 'O6', -1, "Believe that too much tax money goes to support artists", 0],
  ['O6g', 'O6', -1, "Believe laws should be strictly enforced", 0],
  ['O6h', 'O6', -1, "Believe that we coddle criminals too much", 0],
  ['O6i', 'O6', -1, "Believe that we should be tough on crime", 118],
  ['O6j', 'O6', -1, "Like to stand during the national anthem", 0],
  ['A1a', 'A1',  1, "Trust others", 4],
  ['A1b', 'A1',  1, "Believe that others have good intentions", 34],
  ['A1c', 'A1',  1, "Trust what people say", 64],
  ['A1d', 'A1',  1, "Believe that people are basically moral", 0],
  ['A1e', 'A1',  1, "Believe in human goodness", 0],
  ['A1f', 'A1',  1, "Think that all will be well", 0],
  ['A1g', 'A1', -1, "Distrust people", 94],
  ['A1h', 'A1', -1, "Suspect hidden motives in others", 0],
  ['A1i', 'A1', -1, "Am wary of others", 0],
  ['A1j', 'A1', -1, "Believe that people are essentially evil", 0],
  ['A2a', 'A2',  1, "Would never cheat on my taxes", 0],
  ['A2b', 'A2',  1, "Stick to the rules", 0],
  ['A2c', 'A2', -1, "Use flattery to get ahead", 0],
  ['A2d', 'A2', -1, "Use others for my own ends", 9],
  ['A2e', 'A2', -1, "Know how to get around the rules", 0],
  ['A2f', 'A2', -1, "Cheat to get ahead", 39],
  ['A2g', 'A2', -1, "Put people under pressure", 0],
  ['A2h', 'A2', -1, "Pretend to be concerned for others", 0],
  ['A2i', 'A2', -1, "Take advantage of others", 69],
  ['A2j', 'A2', -1, "Obstruct others' plans", 99],
  ['A3a', 'A3',  1, "Make people feel welcome", 0],
  ['A3b', 'A3',  1, "Anticipate the needs of others", 0],
  ['A3c', 'A3',  1, "Love to help others", 14],
  ['A3d', 'A3',  1, "Am concerned about others", 44],
  ['A3e', 'A3',  1, "Have a good word for everyone", 0],
  ['A3f', 'A3', -1, "Look down on others", 0],
  ['A3g', 'A3', -1, "Am indifferent to the feelings of others", 74],
  ['A3h', 'A3', -1, "Make people feel uncomfortable", 0],
  ['A3i', 'A3', -1, "Turn my back on others", 0],
  ['A3j', 'A3', -1, "Take no time for others", 104],
  ['A4a', 'A4',  1, "Am easy to satisfy", 0],
  ['A4b', 'A4',  1, "Can't stand confrontations", 0],
  ['A4c', 'A4',  1, "Hate to seem pushy", 0],
  ['A4d', 'A4', -1, "Have a sharp tongue", 0],
  ['A4e', 'A4', -1, "Contradict others", 0],
  ['A4f', 'A4', -1, "Love a good fight", 19],
  ['A4g', 'A4', -1, "Yell at people", 49],
  ['A4h', 'A4', -1, "Insult people", 79],
  ['A4i', 'A4', -1, "Get back at others", 109],
  ['A4j', 'A4', -1, "Hold a grudge", 0],
  ['A5a', 'A5',  1, "Dislike being the center of attention", 0],
  ['A5b', 'A5',  1, "Dislike talking about myself", 0],
  ['A5c', 'A5',  1, "Consider myself an average person", 0],
  ['A5d', 'A5',  1, "Seldom toot my own horn", 0],
  ['A5e', 'A5', -1, "Believe that I am better than others", 24],
  ['A5f', 'A5', -1, "Think highly of myself", 54],
  ['A5g', 'A5', -1, "Have a high opinion of myself", 84],
  ['A5h', 'A5', -1, "Know the answers to many questions", 0],
  ['A5i', 'A5', -1, "Boast about my virtues", 114],
  ['A5j', 'A5', -1, "Make myself the center of attention", 0],
  ['A6a', 'A6',  1, "Sympathize with the homeless", 29],
  ['A6b', 'A6',  1, "Feel sympathy for those who are worse off than myself", 59],
  ['A6c', 'A6',  1, "Value cooperation over competition", 0],
  ['A6d', 'A6',  1, "Suffer from others' sorrows", 0],
  ['A6e', 'A6', -1, "Am not interested in other people's problems", 89],
  ['A6f', 'A6', -1, "Tend to dislike soft-hearted people", 0],
  ['A6g', 'A6', -1, "Believe in an eye for an eye", 0],
  ['A6h', 'A6', -1, "Try not to think about the needy", 119],
  ['A6i', 'A6', -1, "Believe people should fend for themselves", 0],
  ['A6j', 'A6', -1, "Can't stand weak people", 0],
  ['C1a', 'C1',  1, "Complete tasks successfully", 5],
  ['C1b', 'C1',  1, "Excel in what I do", 35],
  ['C1c', 'C1',  1, "Handle tasks smoothly", 65],
  ['C1d', 'C1',  1, "Am sure of my ground", 0],
  ['C1e', 'C1',  1, "Come up with good solutions", 0],
  ['C1f', 'C1',  1, "Know how to get things done", 95],
  ['C1g', 'C1', -1, "Misjudge situations", 0],
  ['C1h', 'C1', -1, "Don't understand things", 0],
  ['C1i', 'C1', -1, "Have little to contribute", 0],
  ['C1j', 'C1', -1, "Don't see the consequences of things", 0],
  ['C2a', 'C2',  1, "Like order", 0],
  ['C2b', 'C2',  1, "Like to tidy up", 10],
  ['C2c', 'C2',  1, "Want everything to be \"just right\"", 0],
  ['C2d', 'C2',  1, "Love order and regularity", 0],
  ['C2e', 'C2',  1, "Do things according to a plan", 0],
  ['C2f', 'C2', -1, "Often forget to put things back in their proper place", 40],
  ['C2g', 'C2', -1, "Leave a mess in my room", 70],
  ['C2h', 'C2', -1, "Leave my belongings around", 100],
  ['C2i', 'C2', -1, "Am not bothered by messy people", 0],
  ['C2j', 'C2', -1, "Am not bothered by disorder", 0],
  ['C3a', 'C3',  1, "Try to follow the rules", 0],
  ['C3b', 'C3',  1, "Keep my promises", 15],
  ['C3c', 'C3',  1, "Pay my bills on time", 0],
  ['C3d', 'C3',  1, "Tell the truth", 45],
  ['C3e', 'C3',  1, "Listen to my conscience", 0],
  ['C3f', 'C3', -1, "Break rules", 75],
  ['C3g', 'C3', -1, "Break my promises", 105],
  ['C3h', 'C3', -1, "Get others to do my duties", 0],
  ['C3i', 'C3', -1, "Do the opposite of what is asked", 0],
  ['C3j', 'C3', -1, "Misrepresent the facts", 0],
  ['C4a', 'C4',  1, "Go straight for the goal", 0],
  ['C4b', 'C4',  1, "Work hard", 20],
  ['C4c', 'C4',  1, "Turn plans into actions", 0],
  ['C4d', 'C4',  1, "Plunge into tasks with all my heart", 0],
  ['C4e', 'C4',  1, "Do more than what's expected of me", 50],
  ['C4f', 'C4',  1, "Set high standards for myself and others", 0],
  ['C4g', 'C4',  1, "Demand quality", 0],
  ['C4h', 'C4', -1, "Am not highly motivated to succeed", 0],
  ['C4i', 'C4', -1, "Do just enough work to get by", 80],
  ['C4j', 'C4', -1, "Put little time and effort into my work", 110],
  ['C5a', 'C5',  1, "Get chores done right away", 0],
  ['C5b', 'C5',  1, "Am always prepared", 25],
  ['C5c', 'C5',  1, "Start tasks right away", 0],
  ['C5d', 'C5',  1, "Get to work at once", 0],
  ['C5e', 'C5',  1, "Carry out my plans", 55],
  ['C5f', 'C5', -1, "Find it difficult to get down to work", 0],
  ['C5g', 'C5', -1, "Waste my time", 85],
  ['C5h', 'C5', -1, "Need a push to get started", 0],
  ['C5i', 'C5', -1, "Have difficulty starting tasks", 115],
  ['C5j', 'C5', -1, "Postpone decisions", 0],
  ['C6a', 'C6',  1, "Avoid mistakes", 0],
  ['C6b', 'C6',  1, "Choose my words with care", 0],
  ['C6c', 'C6',  1, "Stick to my chosen path", 0],
  ['C6d', 'C6', -1, "Jump into things without thinking", 30],
  ['C6e', 'C6', -1, "Make rash decisions", 60],
  ['C6f', 'C6', -1, "Like to act on a whim", 0],
  ['C6g', 'C6', -1, "Rush into things", 90],
  ['C6h', 'C6', -1, "Do crazy things", 0],
  ['C6i', 'C6', -1, "Act without thinking", 120],
  ['C6j', 'C6', -1, "Often make last-minute plans", 0],
];

// What each facet measures and what a high or low score means.
export const FACET_TEXT = {
  "N1": {
    "what": "How often you feel nervous, tense or worried about what might go wrong",
    "high": "Your mind often runs ahead to what could go wrong, leaving you tense or on edge. You're well prepared as a result, though worry can keep you up at night.",
    "low": "You rarely feel nervous and don't dwell on worst-case scenarios. You stay relaxed and clear-headed, though you may sometimes overlook real risks."
  },
  "N2": {
    "what": "How quickly irritation and anger rise in you when things go wrong",
    "high": "Your temper runs warm: frustration builds fast when people or plans let you down. That fire can drive change, though it may flare before you think it through.",
    "low": "It takes a lot to make you angry, and irritation tends to pass without much fuss. You stay level-headed, though you might hold back anger that is justified."
  },
  "N3": {
    "what": "How prone you are to low, discouraged moods (a tendency, not a diagnosis)",
    "high": "You're more prone than most to low moods, and setbacks can leave you discouraged for a while. You see hard truths clearly, though gloomy spells can drain your drive.",
    "low": "You rarely feel down for long and tend to stay hopeful after setbacks. Your steady outlook keeps you going, though you may brush past sadness that deserves attention."
  },
  "N4": {
    "what": "How much you worry about being judged and how easily you feel awkward",
    "high": "You keep a close eye on how you come across, and social slips can make you cringe for days. That care makes you considerate, though it may stop you from speaking up.",
    "low": "You feel at ease around others and rarely worry about how you look or sound. You're socially confident, though you may not notice when a joke lands badly."
  },
  "N5": {
    "what": "How hard you find it to resist cravings, urges and temptations",
    "high": "When you want something, like a snack, a purchase or one more episode, saying no is hard. You enjoy life's pleasures fully, though you may regret giving in later.",
    "low": "Cravings and temptations rarely get the better of you, and you seldom overdo things. Your self-control serves you well, though you may deny yourself simple pleasures."
  },
  "N6": {
    "what": "How easily heavy pressure leaves you feeling swamped or stuck",
    "high": "When pressure piles up, you can feel swamped and unsure where to start. You're honest about your limits, though you may need extra support to regain your footing.",
    "low": "When things go wrong, you stay composed and work the problem. People lean on you in a crisis, though you may expect others to cope as easily as you do."
  },
  "E1": {
    "what": "How warmly and openly you reach out to people, including new ones",
    "high": "You greet people with genuine warmth and can make a stranger feel like an old friend. Connections come easily, though not everyone is ready for closeness that fast.",
    "low": "You keep a polite distance with people you don't know well and let closeness build slowly. Your bonds run deep, though newcomers may find you hard to read at first."
  },
  "E2": {
    "what": "How much you enjoy crowds, parties and being around lots of people",
    "high": "Parties, festivals and packed rooms feel like home, and you feed off the buzz. You bring energy to any gathering, though long stretches alone may leave you restless.",
    "low": "You'd pick a dinner for two over a packed party any day. You protect your space well, though you might skip gatherings you would actually have enjoyed."
  },
  "E3": {
    "what": "How comfortable you are leading, deciding and making your voice heard",
    "high": "You're quick to share opinions and comfortable steering decisions. Groups often look to you for direction, though quieter voices may get drowned out around you.",
    "low": "You're happy to support rather than steer, and you rarely push your views forward. You make a great teammate, though your good ideas may go unheard."
  },
  "E4": {
    "what": "How full and fast you like your days to be",
    "high": "Your calendar is full and you like it that way; you thrive on momentum. You get a lot done, though slowing down feels hard and you risk running on empty.",
    "low": "You take life at an unhurried speed, with room to breathe between plans. You're less prone to burnout, though busier people may rush you more than you'd like."
  },
  "E5": {
    "what": "How much you crave thrills, stimulation and a bit of risk",
    "high": "Adrenaline appeals to you: fast rides, loud music, spur-of-the-moment adventures. Life with you is rarely dull, though some risks may look less wise in hindsight.",
    "low": "You find enjoyment in calmer things and see little appeal in risk for its own sake. You stay safe and steady, though friends may find you hard to lure into adventures."
  },
  "E6": {
    "what": "How readily you feel and show joy, fun and lightheartedness",
    "high": "Joy and enthusiasm come easily to you, and your laughter tends to spread. You brighten a room, though you may find it hard to sit with other people's low moods.",
    "low": "Your good feelings run quiet rather than bubbly. You come across as composed and serious, though others may assume you're unhappy when you're simply content."
  },
  "O1": {
    "what": "How much your mind wanders into daydreams, stories and what-ifs",
    "high": "Your inner world is vivid: you picture scenes, invent scenarios and play out possibilities. It fuels your creativity, though dull tasks may lose you to daydreams.",
    "low": "Your thoughts stay anchored in what is real and in front of you. You're focused and clear-headed, though picturing things that don't exist yet can take more effort."
  },
  "O2": {
    "what": "How strongly music, art, design and natural beauty affect you",
    "high": "A song, a painting or a view can stop you in your tracks. Beauty enriches your days, though careless or ugly surroundings may bother you more than most.",
    "low": "Art and aesthetics aren't a big draw; you value things for how well they work. You're refreshingly practical, though you may miss what moves other people."
  },
  "O3": {
    "what": "How closely you notice, feel and value your own emotions",
    "high": "You're tuned in to your feelings and can usually name them. That self-awareness guides you well, though strong emotions may sometimes sway your judgment.",
    "low": "You don't spend much time analyzing your emotions and mostly keep them to yourself. You stay level and practical, though putting feelings into words can be hard."
  },
  "O4": {
    "what": "How much you seek variety and change over routine and the familiar",
    "high": "You'd rather try the new restaurant, the new route, the new hobby. You adapt well to change, though settled routines may start to feel like a cage.",
    "low": "You know what you like and see no need to fix what works. Your habits give you stability, though big changes may take a while to feel comfortable."
  },
  "O5": {
    "what": "How much you enjoy abstract ideas and thinking for its own sake (a style, not IQ)",
    "high": "You love turning an idea over to see how it works, just for the pleasure of it. You think deeply, though you may overthink simple choices or lose others in theory.",
    "low": "You'd rather solve a practical problem than debate a theory. You're down-to-earth and decisive, though you may dismiss ideas that need time to grasp."
  },
  "O6": {
    "what": "How readily you question rules, customs and authority (not about party politics)",
    "high": "Tradition alone doesn't convince you; rules have to earn your respect. You push thinking forward, though you may discard customs that still serve a purpose.",
    "low": "You value tradition and the wisdom built into established ways. You help keep things steady, though you may resist change even when it's overdue."
  },
  "A1": {
    "what": "How readily you give people the benefit of the doubt",
    "high": "You expect the best of people and take them at their word. That openness builds strong bonds, though it can leave you exposed to being let down.",
    "low": "You're careful about whom you trust and want people to prove themselves first. You're hard to fool, though your guard may keep good people at arm's length."
  },
  "A2": {
    "what": "How plainly and sincerely you deal with people, versus playing it strategically",
    "high": "You say what you mean and would rather lose fairly than win through games. People trust your word, though those who play tactically may get the upper hand.",
    "low": "You're willing to be strategic and hold your cards close to get results. You handle tricky situations well, though people may sometimes wonder what you really think."
  },
  "A3": {
    "what": "How much you go out of your way to help and look after others",
    "high": "You're the first to offer a lift, a meal or a listening ear. You make a real difference to people, though you may neglect your own needs along the way.",
    "low": "You keep your energy for your own goals and expect people to manage their own affairs. Your boundaries are healthy, though others may find you hard to call on."
  },
  "A4": {
    "what": "How far you'll bend to keep the peace when you disagree with someone",
    "high": "Arguments make you uneasy, so you look for middle ground fast. You're easy to work with, though you may swallow your own wishes to avoid friction.",
    "low": "You'll argue your case and won't back down just to keep the peace. You stand up for what you believe, though your readiness to fight may strain some relationships."
  },
  "A5": {
    "what": "How much you play down your achievements rather than talk them up",
    "high": "You'd rather let your work speak than talk yourself up, and praise can make you squirm. People find you easy to be around, though your talents may go unnoticed.",
    "low": "You're comfortable talking about your strengths and successes. You know your worth and sell yourself well, though some may mistake your confidence for showing off."
  },
  "A6": {
    "what": "How strongly other people's pain and hardship move you",
    "high": "Other people's hardships touch you deeply and stay with you. Your compassion is a gift to those around you, though carrying their pain can leave you drained.",
    "low": "You face hard situations with a cool head and weigh what's fair over what tugs at the heart. You're even-handed, though some may read your calm as a lack of feeling."
  },
  "C1": {
    "what": "How capable you feel of handling tasks and reaching your goals",
    "high": "You trust yourself to figure things out and get results. That belief keeps you moving forward, though it can tempt you to take on more than is realistic.",
    "low": "You sometimes doubt you can handle what's ahead and may hesitate to take things on. You're realistic about your limits, though doubt may stop you from trying."
  },
  "C2": {
    "what": "How much you like neatness, structure and everything in its place",
    "high": "Your space, files and calendar tend to be neat and well arranged. Things run smoothly around you, though mess and last-minute changes may stress you more than most.",
    "low": "You don't mind a bit of mess and prefer flexibility to fixed schedules. You're relaxed and adaptable, though things can go missing and finding them eats up time."
  },
  "C3": {
    "what": "How seriously you take promises, obligations and rules",
    "high": "When you commit to something, you see it through, and you play by the rules. People count on you, though you may feel guilty when you can't meet every expectation.",
    "low": "You treat rules and obligations as flexible guides rather than fixed duties. You adapt to circumstances, though others may wonder whether they can count on you."
  },
  "C4": {
    "what": "How hard you push yourself toward high standards and big goals",
    "high": "You set ambitious targets and keep raising the bar. Your drive gets results, though you may find it hard to rest or feel satisfied with what you've achieved.",
    "low": "You aim for good enough and don't feel driven to outdo anyone. You keep a healthy balance, though you may coast when a goal deserves more effort."
  },
  "C5": {
    "what": "How well you get going and keep going when a task isn't fun",
    "high": "Once you decide to do something, you get it done, mood or no mood. Procrastination rarely wins, though you may push on when rest would serve you better.",
    "low": "Dull tasks are hard for you to start and easy to drop, so you tend to put them off. You follow your interest and energy, though important chores can pile up."
  },
  "C6": {
    "what": "How long you deliberate before you act, speak or decide",
    "high": "You weigh your options and look before you leap. You avoid costly mistakes, though chances that need a quick yes may pass you by.",
    "low": "You decide quickly and trust your gut. You seize opportunities fast, though you may later wish you had stopped to think first."
  }
};

// Type code letters (SLOAN notation). "word" is shown to the user (gentler than four of the SLOAN words, kept in "sloan");
// adj + noun build the archetype name ("The <adj of the 2nd most distinctive trait> <noun of the most distinctive>").
export const POLES = {
  "E": {
    "high": {
      "letter": "S",
      "word": "Social",
      "sloan": "Social",
      "plain": "energized by people",
      "adj": "Outgoing",
      "noun": "Connector"
    },
    "low": {
      "letter": "R",
      "word": "Reserved",
      "sloan": "Reserved",
      "plain": "recharges with alone time",
      "adj": "Quiet",
      "noun": "Observer"
    }
  },
  "N": {
    "high": {
      "letter": "L",
      "word": "Sensitive",
      "sloan": "Limbic",
      "plain": "feels things intensely",
      "adj": "Sensitive",
      "noun": "Lookout"
    },
    "low": {
      "letter": "C",
      "word": "Calm",
      "sloan": "Calm",
      "plain": "steady under pressure",
      "adj": "Steady",
      "noun": "Anchor"
    }
  },
  "C": {
    "high": {
      "letter": "O",
      "word": "Organized",
      "sloan": "Organized",
      "plain": "plans and follows through",
      "adj": "Methodical",
      "noun": "Planner"
    },
    "low": {
      "letter": "U",
      "word": "Flexible",
      "sloan": "Unstructured",
      "plain": "goes with the flow",
      "adj": "Spontaneous",
      "noun": "Improviser"
    }
  },
  "A": {
    "high": {
      "letter": "A",
      "word": "Accommodating",
      "sloan": "Accommodating",
      "plain": "puts harmony first",
      "adj": "Gentle",
      "noun": "Peacemaker"
    },
    "low": {
      "letter": "E",
      "word": "Direct",
      "sloan": "Egocentric",
      "plain": "puts own views first",
      "adj": "Independent",
      "noun": "Maverick"
    }
  },
  "O": {
    "high": {
      "letter": "I",
      "word": "Inquisitive",
      "sloan": "Inquisitive",
      "plain": "hungry for new ideas",
      "adj": "Curious",
      "noun": "Explorer"
    },
    "low": {
      "letter": "N",
      "word": "Practical",
      "sloan": "Non-curious",
      "plain": "prefers the familiar",
      "adj": "Practical",
      "noun": "Pragmatist"
    }
  }
};
export const BALANCED = {
  "name": "The All-Rounder",
  "blurb": "You sit near the middle on all five traits, so you can lean either way as life demands. That flexibility is a strength, and your daily answers will reveal subtler leanings over time."
};

// Norms: [mean, SD] per scale as a mean item score (1-5), for the whole sample and by sex.
// Source: Kajonius, P. J., & Johnson, J. A. (2018). Sex differences in 30 facets of the five factor model of personality
// in the large public (N = 320,128). Personality and Individual Differences, 129, 126-130, Table 1 (the total-sample values
// also appear in Kajonius & Johnson 2019, EJOP 15(2), Table A1). Published as facet sums of 4 items (4-20) and domain means
// of the six facet sums (4-20); divided by 4 here. Sample: US online volunteers, ages 19-69 (mean 28), 60% women.
// Every value was checked against the source twice, independently.
export const NORMS = {
  "source": "Kajonius & Johnson (2018), 320,128 people who took the IPIP-NEO-120 online",
  "unit": "mean item score 1-5 (published facet sums and domain means of facet sums, 4-20, divided by 4)",
  "groups": {
    "all": {
      "N": [
        2.775,
        0.665
      ],
      "E": [
        3.4225,
        0.59
      ],
      "O": [
        3.4275,
        0.515
      ],
      "A": [
        3.7175,
        0.5025
      ],
      "C": [
        3.7375,
        0.585
      ],
      "N1": [
        3.0175,
        0.9425
      ],
      "N2": [
        2.8775,
        1.0275
      ],
      "N3": [
        2.3375,
        0.9675
      ],
      "N4": [
        2.9225,
        0.91
      ],
      "N5": [
        2.985,
        0.86
      ],
      "N6": [
        2.5175,
        0.9075
      ],
      "E1": [
        3.62,
        0.9
      ],
      "E2": [
        3.09,
        1.005
      ],
      "E3": [
        3.64,
        0.8575
      ],
      "E4": [
        3.21,
        0.7875
      ],
      "E5": [
        3.13,
        0.83
      ],
      "E6": [
        3.8375,
        0.8
      ],
      "O1": [
        3.65,
        0.8525
      ],
      "O2": [
        3.6675,
        0.895
      ],
      "O3": [
        3.8,
        0.7525
      ],
      "O4": [
        3.07,
        0.815
      ],
      "O5": [
        3.625,
        0.8875
      ],
      "O6": [
        2.7575,
        0.9175
      ],
      "A1": [
        3.3575,
        0.885
      ],
      "A2": [
        4.1575,
        0.72
      ],
      "A3": [
        4.18,
        0.64
      ],
      "A4": [
        3.775,
        0.8725
      ],
      "A5": [
        3.085,
        0.8375
      ],
      "A6": [
        3.7575,
        0.775
      ],
      "C1": [
        4.08,
        0.6
      ],
      "C2": [
        3.3075,
        1.0775
      ],
      "C3": [
        4.08,
        0.6425
      ],
      "C4": [
        4.015,
        0.7725
      ],
      "C5": [
        3.5175,
        0.79
      ],
      "C6": [
        3.42,
        1.0225
      ]
    },
    "men": {
      "N": [
        2.62,
        0.6475
      ],
      "E": [
        3.42,
        0.605
      ],
      "O": [
        3.37,
        0.53
      ],
      "A": [
        3.5475,
        0.52
      ],
      "C": [
        3.6925,
        0.59
      ],
      "N1": [
        2.7125,
        0.9075
      ],
      "N2": [
        2.7775,
        1.0375
      ],
      "N3": [
        2.225,
        0.95
      ],
      "N4": [
        2.86,
        0.91
      ],
      "N5": [
        2.91,
        0.855
      ],
      "N6": [
        2.2325,
        0.8425
      ],
      "E1": [
        3.58,
        0.915
      ],
      "E2": [
        3.06,
        1.01
      ],
      "E3": [
        3.7225,
        0.8275
      ],
      "E4": [
        3.095,
        0.79
      ],
      "E5": [
        3.27,
        0.82
      ],
      "E6": [
        3.785,
        0.825
      ],
      "O1": [
        3.7025,
        0.835
      ],
      "O2": [
        3.4875,
        0.9325
      ],
      "O3": [
        3.5175,
        0.7675
      ],
      "O4": [
        3.1175,
        0.81
      ],
      "O5": [
        3.7425,
        0.875
      ],
      "O6": [
        2.6525,
        0.95
      ],
      "A1": [
        3.3475,
        0.875
      ],
      "A2": [
        3.985,
        0.77
      ],
      "A3": [
        3.9875,
        0.675
      ],
      "A4": [
        3.605,
        0.88
      ],
      "A5": [
        2.8625,
        0.82
      ],
      "A6": [
        3.4975,
        0.81
      ],
      "C1": [
        4.095,
        0.6
      ],
      "C2": [
        3.24,
        1.0475
      ],
      "C3": [
        4.005,
        0.665
      ],
      "C4": [
        3.905,
        0.8125
      ],
      "C5": [
        3.465,
        0.7975
      ],
      "C6": [
        3.4475,
        1.005
      ]
    },
    "women": {
      "N": [
        2.88,
        0.655
      ],
      "E": [
        3.4225,
        0.58
      ],
      "O": [
        3.465,
        0.5025
      ],
      "A": [
        3.8325,
        0.4575
      ],
      "C": [
        3.765,
        0.58
      ],
      "N1": [
        3.22,
        0.9125
      ],
      "N2": [
        2.9425,
        1.015
      ],
      "N3": [
        2.41,
        0.97
      ],
      "N4": [
        2.9625,
        0.9075
      ],
      "N5": [
        3.035,
        0.8575
      ],
      "N6": [
        2.705,
        0.9025
      ],
      "E1": [
        3.645,
        0.8875
      ],
      "E2": [
        3.11,
        1
      ],
      "E3": [
        3.585,
        0.8725
      ],
      "E4": [
        3.2875,
        0.7775
      ],
      "E5": [
        3.0375,
        0.8225
      ],
      "E6": [
        3.8725,
        0.7825
      ],
      "O1": [
        3.615,
        0.86
      ],
      "O2": [
        3.785,
        0.85
      ],
      "O3": [
        3.985,
        0.68
      ],
      "O4": [
        3.0375,
        0.815
      ],
      "O5": [
        3.545,
        0.8875
      ],
      "O6": [
        2.825,
        0.89
      ],
      "A1": [
        3.365,
        0.89
      ],
      "A2": [
        4.2725,
        0.6625
      ],
      "A3": [
        4.3075,
        0.5775
      ],
      "A4": [
        3.8875,
        0.85
      ],
      "A5": [
        3.2325,
        0.815
      ],
      "A6": [
        3.93,
        0.7
      ],
      "C1": [
        4.0725,
        0.6
      ],
      "C2": [
        3.35,
        1.095
      ],
      "C3": [
        4.1275,
        0.625
      ],
      "C4": [
        4.09,
        0.7375
      ],
      "C5": [
        3.55,
        0.7825
      ],
      "C6": [
        3.4025,
        1.0325
      ]
    }
  }
};

// Internal consistency (Cronbach's alpha), Johnson (2014) Table 2, IPIP-NEO-120 Internet sample (N = 619,150).
// Used for the error band around each score.
export const ALPHA = {
  "O": 0.81,
  "C": 0.9,
  "E": 0.89,
  "A": 0.86,
  "N": 0.9,
  "N1": 0.78,
  "N2": 0.87,
  "N3": 0.85,
  "N4": 0.7,
  "N5": 0.69,
  "N6": 0.76,
  "E1": 0.81,
  "E2": 0.79,
  "E3": 0.85,
  "E4": 0.69,
  "E5": 0.73,
  "E6": 0.79,
  "O1": 0.74,
  "O2": 0.74,
  "O3": 0.65,
  "O4": 0.7,
  "O5": 0.73,
  "O6": 0.63,
  "A1": 0.85,
  "A2": 0.74,
  "A3": 0.73,
  "A4": 0.71,
  "A5": 0.73,
  "A6": 0.72,
  "C1": 0.77,
  "C2": 0.83,
  "C3": 0.67,
  "C4": 0.79,
  "C5": 0.71,
  "C6": 0.88
};

// Retest reliability of IPIP Big Five domain scales over up to two months: Gnambs (2014), J. Research in Personality 52,
// 20-28, Table 3 (IPIP measures, k = 21, N = 6,668). No retest study exists for the IPIP-NEO-120 itself.
// Used by the reliable change index (Jacobson & Truax 1991) to tell real change from noise.
export const RETEST = {
  "O": 0.778,
  "C": 0.798,
  "E": 0.859,
  "A": 0.736,
  "N": 0.799
};

// Digital twin: areas of life and the built-in daily questions (depth 1 light → 3 deep).
export const TWIN_AREAS = [
  {
    "key": "story",
    "name": "Life story",
    "why": "Where you come from and the moments that shaped you, so the twin can recall your past and explain how you became who you are."
  },
  {
    "key": "values",
    "name": "Values & beliefs",
    "why": "What you stand for, believe and would refuse to do, so the twin takes the positions you would and weighs right and wrong the way you do."
  },
  {
    "key": "goals",
    "name": "Goals & motivation",
    "why": "What you are working towards and what keeps you going, so the twin can predict your priorities and the plans you would make."
  },
  {
    "key": "people",
    "name": "Relationships",
    "why": "Who matters to you and how you support, clash with and stay close to them, so the twin knows your people and treats others the way you do."
  },
  {
    "key": "work",
    "name": "Work & learning",
    "why": "How you work, learn, lead and handle pressure, so the twin can reason about tasks, colleagues and career choices the way you would."
  },
  {
    "key": "decisions",
    "name": "Decisions & thinking",
    "why": "How you weigh risk, money, time and evidence, quirks included, so the twin chooses the way you actually do rather than the textbook answer."
  },
  {
    "key": "emotions",
    "name": "Emotions & stress",
    "why": "What lifts you, what gets to you and how you cope, so the twin reacts with your emotional patterns instead of a generic calm."
  },
  {
    "key": "habits",
    "name": "Daily life & habits",
    "why": "Your routines, home, money and health habits, so the twin knows how your ordinary days really run and what you would do on one."
  },
  {
    "key": "tastes",
    "name": "Tastes & favourites",
    "why": "Your concrete likes and dislikes in food, music, films, places and things, so the twin can make the picks and recommendations you would."
  },
  {
    "key": "voice",
    "name": "Humour & how you talk",
    "why": "Real samples of how you write, joke and phrase things with different people, so the twin sounds like you and not like an AI."
  },
  {
    "key": "growth",
    "name": "Self-image & growth",
    "why": "How you see yourself, your strengths and blind spots and how you are changing, so the twin keeps an honest self-image and can track your development."
  },
  {
    "key": "scenarios",
    "name": "What would you do?",
    "why": "Your choices in concrete everyday dilemmas and simple money-sharing games, so the twin learns how you actually act, not just how you describe yourself."
  }
];
export const TWIN_QUESTIONS = [
  {
    "id": "story-01",
    "area": "story",
    "depth": 1,
    "text": "In three sentences, give me the short version of your life story so far.",
    "kind": "text"
  },
  {
    "id": "story-02",
    "area": "story",
    "depth": 1,
    "text": "Where were you living when you were about 16, and who lived with you?",
    "kind": "text"
  },
  {
    "id": "story-03",
    "area": "story",
    "depth": 1,
    "text": "What's a happy childhood memory that still comes back to you? Describe the scene.",
    "kind": "text"
  },
  {
    "id": "story-04",
    "area": "story",
    "depth": 1,
    "text": "What did the adults who raised you do for work when you were a kid?",
    "kind": "text"
  },
  {
    "id": "story-05",
    "area": "story",
    "depth": 1,
    "text": "Tell me about your first job, or the first money you ever earned yourself.",
    "kind": "text"
  },
  {
    "id": "story-06",
    "area": "story",
    "depth": 1,
    "text": "What were you known for at school, among classmates or teachers?",
    "kind": "text"
  },
  {
    "id": "story-07",
    "area": "story",
    "depth": 2,
    "text": "Think of a crossroads earlier in your life where you picked one path over another. What were the options, and what tipped your choice?",
    "kind": "text"
  },
  {
    "id": "story-08",
    "area": "story",
    "depth": 2,
    "text": "If your life so far were a book, what would its chapters be called?",
    "kind": "text"
  },
  {
    "id": "story-09",
    "area": "story",
    "depth": 2,
    "text": "Who outside your family shaped you most while you were growing up, and how?",
    "kind": "text"
  },
  {
    "id": "story-10",
    "area": "story",
    "depth": 2,
    "text": "What were the unwritten rules in your home growing up, and which one did you push back on most?",
    "kind": "text"
  },
  {
    "id": "story-11",
    "area": "story",
    "depth": 2,
    "text": "What's the biggest move or change of surroundings you've been through, and how did you handle the first few weeks?",
    "kind": "text"
  },
  {
    "id": "story-12",
    "area": "story",
    "depth": 2,
    "text": "What's a high point of your life so far, a moment that felt truly great? Walk me through it.",
    "kind": "text"
  },
  {
    "id": "story-13",
    "area": "story",
    "depth": 3,
    "text": "Without going into anything you'd rather keep private, what's a hard chapter you got through, and what helped you most?",
    "kind": "text"
  },
  {
    "id": "story-14",
    "area": "story",
    "depth": 3,
    "text": "What's something from your upbringing that you've deliberately chosen to do differently in your own life?",
    "kind": "text"
  },
  {
    "id": "story-15",
    "area": "story",
    "depth": 3,
    "text": "Looking back over your whole life, what thread or theme keeps showing up?",
    "kind": "text"
  },
  {
    "id": "values-01",
    "area": "values",
    "depth": 1,
    "text": "What's something you'd refuse to do even if it paid very well?",
    "kind": "text"
  },
  {
    "id": "values-02",
    "area": "values",
    "depth": 1,
    "text": "When a rule seems pointless to you, what do you usually do?",
    "kind": "choice",
    "options": [
      "Follow it anyway",
      "Quietly work around it",
      "Question it openly",
      "Ignore it"
    ]
  },
  {
    "id": "values-03",
    "area": "values",
    "depth": 1,
    "text": "Some people give to charity regularly, some help in other ways, and some don't give at all. What does giving look like for you?",
    "kind": "text"
  },
  {
    "id": "values-04",
    "area": "values",
    "depth": 1,
    "text": "Some people vote in every election, others rarely or never. What's your own pattern, and what shapes it?",
    "kind": "text"
  },
  {
    "id": "values-05",
    "area": "values",
    "depth": 1,
    "text": "What's a tradition you keep up, from your family, culture or faith, and what does it involve?",
    "kind": "text"
  },
  {
    "id": "values-06",
    "area": "values",
    "depth": 1,
    "text": "When a group shares a reward, what seems fairest to you?",
    "kind": "choice",
    "options": [
      "Equal shares for everyone",
      "More for those who need it",
      "More for those who did more"
    ]
  },
  {
    "id": "values-07",
    "area": "values",
    "depth": 2,
    "text": "What part, if any, does religion or spirituality play in your life these days?",
    "kind": "text"
  },
  {
    "id": "values-08",
    "area": "values",
    "depth": 2,
    "text": "Which issue in your country or the world do you care about most, and where do you stand on it?",
    "kind": "text"
  },
  {
    "id": "values-09",
    "area": "values",
    "depth": 2,
    "text": "What's a view you held strongly a few years ago that you've since changed? What changed it?",
    "kind": "text"
  },
  {
    "id": "values-10",
    "area": "values",
    "depth": 2,
    "text": "When honesty and kindness pull in different directions, which usually wins for you? Tell me about the last time it happened.",
    "kind": "text"
  },
  {
    "id": "values-11",
    "area": "values",
    "depth": 2,
    "text": "How much do you trust institutions like the police, the courts or the government, and what experience shaped that?",
    "kind": "text"
  },
  {
    "id": "values-12",
    "area": "values",
    "depth": 2,
    "text": "Think of someone you see as a genuinely good person. What do they do that makes you see them that way?",
    "kind": "text"
  },
  {
    "id": "values-13",
    "area": "values",
    "depth": 3,
    "text": "Which belief of yours puts you in the minority among the people you know?",
    "kind": "text"
  },
  {
    "id": "values-14",
    "area": "values",
    "depth": 3,
    "text": "Tell me about a time standing by your values cost you something. How do you see it now?",
    "kind": "text"
  },
  {
    "id": "values-15",
    "area": "values",
    "depth": 3,
    "text": "What do you value most in life right now, and how did it shape a choice you made this year?",
    "kind": "text"
  },
  {
    "id": "goals-01",
    "area": "goals",
    "depth": 1,
    "text": "What's one thing you're working towards this month?",
    "kind": "text"
  },
  {
    "id": "goals-02",
    "area": "goals",
    "depth": 1,
    "text": "What's on your 'someday' list that you still haven't done?",
    "kind": "text"
  },
  {
    "id": "goals-03",
    "area": "goals",
    "depth": 1,
    "text": "What's something you're really looking forward to in the next few months?",
    "kind": "text"
  },
  {
    "id": "goals-04",
    "area": "goals",
    "depth": 1,
    "text": "For the next year, which would you rather have more of?",
    "kind": "choice",
    "options": [
      "Money",
      "Free time"
    ]
  },
  {
    "id": "goals-05",
    "area": "goals",
    "depth": 1,
    "text": "If money were no issue for one year, how would you spend that year?",
    "kind": "text"
  },
  {
    "id": "goals-06",
    "area": "goals",
    "depth": 1,
    "text": "Who do you tell about your goals, and at what point do you tell them?",
    "kind": "text"
  },
  {
    "id": "goals-07",
    "area": "goals",
    "depth": 2,
    "text": "Picture an ordinary Tuesday five years from now that you'd be happy with. What happens in it?",
    "kind": "text"
  },
  {
    "id": "goals-08",
    "area": "goals",
    "depth": 2,
    "text": "What's a goal you dropped along the way, and how do you feel about dropping it now?",
    "kind": "text"
  },
  {
    "id": "goals-09",
    "area": "goals",
    "depth": 2,
    "text": "What would 'doing well in life' look like for you, in concrete terms?",
    "kind": "text"
  },
  {
    "id": "goals-10",
    "area": "goals",
    "depth": 2,
    "text": "Think of a goal you reached. What did the week after reaching it feel like?",
    "kind": "text"
  },
  {
    "id": "goals-11",
    "area": "goals",
    "depth": 2,
    "text": "When you're chasing something hard and progress stalls, what keeps you going?",
    "kind": "text"
  },
  {
    "id": "goals-12",
    "area": "goals",
    "depth": 2,
    "text": "Whose life, real or fictional, looks closest to the one you want, and which part of it?",
    "kind": "text"
  },
  {
    "id": "goals-13",
    "area": "goals",
    "depth": 3,
    "text": "When you're old, what do you hope the people closest to you will say about you?",
    "kind": "text"
  },
  {
    "id": "goals-14",
    "area": "goals",
    "depth": 3,
    "text": "What are you most afraid of never getting to do?",
    "kind": "text"
  },
  {
    "id": "goals-15",
    "area": "goals",
    "depth": 3,
    "text": "What would you change about your life right now if you weren't worried about what others think?",
    "kind": "text"
  },
  {
    "id": "people-01",
    "area": "people",
    "depth": 1,
    "text": "Who do you talk to most days, and what do you usually talk about?",
    "kind": "text"
  },
  {
    "id": "people-02",
    "area": "people",
    "depth": 1,
    "text": "If you got great news today, who would you tell first, and how?",
    "kind": "text"
  },
  {
    "id": "people-03",
    "area": "people",
    "depth": 1,
    "text": "What do your friends usually come to you for?",
    "kind": "text"
  },
  {
    "id": "people-04",
    "area": "people",
    "depth": 1,
    "text": "How did you meet your closest friend?",
    "kind": "text"
  },
  {
    "id": "people-05",
    "area": "people",
    "depth": 1,
    "text": "What's the last thing you did just to make someone else's day better?",
    "kind": "text"
  },
  {
    "id": "people-06",
    "area": "people",
    "depth": 1,
    "text": "At a party where you only know the host, what do you usually do in the first half hour?",
    "kind": "choice",
    "options": [
      "Stick close to the host",
      "Introduce myself around",
      "Find a quiet spot or a task",
      "Plan an early exit"
    ]
  },
  {
    "id": "people-07",
    "area": "people",
    "depth": 2,
    "text": "Who counts as your close family right now, and how would you describe each relationship in a few words?",
    "kind": "text"
  },
  {
    "id": "people-08",
    "area": "people",
    "depth": 2,
    "text": "Think of your last real disagreement with someone close to you. How did it play out?",
    "kind": "text"
  },
  {
    "id": "people-09",
    "area": "people",
    "depth": 2,
    "text": "What's a small thing someone can do that makes you feel truly cared for?",
    "kind": "text"
  },
  {
    "id": "people-10",
    "area": "people",
    "depth": 2,
    "text": "Tell me about a friendship that faded. What happened?",
    "kind": "text"
  },
  {
    "id": "people-11",
    "area": "people",
    "depth": 2,
    "text": "When someone close to you is going through a hard time, what do you actually do?",
    "kind": "text"
  },
  {
    "id": "people-12",
    "area": "people",
    "depth": 2,
    "text": "What role do you usually end up playing in your family or friend group?",
    "kind": "text"
  },
  {
    "id": "people-13",
    "area": "people",
    "depth": 3,
    "text": "Who knows the real you best, and what do they understand about you that others miss?",
    "kind": "text"
  },
  {
    "id": "people-14",
    "area": "people",
    "depth": 3,
    "text": "What's a relationship you wish you'd handled differently, and what would you do now?",
    "kind": "text"
  },
  {
    "id": "people-15",
    "area": "people",
    "depth": 3,
    "text": "What's the hardest thing you've had to tell someone you care about, and how did you say it?",
    "kind": "text"
  },
  {
    "id": "work-01",
    "area": "work",
    "depth": 1,
    "text": "What do you do for work or study, and what does a typical day of it involve?",
    "kind": "text"
  },
  {
    "id": "work-02",
    "area": "work",
    "depth": 1,
    "text": "Which part of your work or studies gives you the most energy?",
    "kind": "text"
  },
  {
    "id": "work-03",
    "area": "work",
    "depth": 1,
    "text": "What's the most tedious part of your work or studies, and how do you get through it?",
    "kind": "text"
  },
  {
    "id": "work-04",
    "area": "work",
    "depth": 1,
    "text": "What matters most to you in a job?",
    "kind": "choice",
    "options": [
      "Pay",
      "Meaningful work",
      "Good people",
      "Freedom",
      "Security"
    ]
  },
  {
    "id": "work-05",
    "area": "work",
    "depth": 1,
    "text": "Who's the best boss or manager you've worked under, and what did they do that others didn't?",
    "kind": "text"
  },
  {
    "id": "work-06",
    "area": "work",
    "depth": 1,
    "text": "What's a skill you picked up in the last year, and how did you go about learning it?",
    "kind": "text"
  },
  {
    "id": "work-07",
    "area": "work",
    "depth": 2,
    "text": "Tell me about a piece of work you're proud of. What did you do that made it good?",
    "kind": "text"
  },
  {
    "id": "work-08",
    "area": "work",
    "depth": 2,
    "text": "How did you end up in your current line of work or study? What decided it?",
    "kind": "text"
  },
  {
    "id": "work-09",
    "area": "work",
    "depth": 2,
    "text": "Think of the last time you got critical feedback at work or school. What did you do with it?",
    "kind": "text"
  },
  {
    "id": "work-10",
    "area": "work",
    "depth": 2,
    "text": "When a deadline is close and the work isn't done, what do you actually do?",
    "kind": "text"
  },
  {
    "id": "work-11",
    "area": "work",
    "depth": 2,
    "text": "What kind of colleague or classmate do you find hardest to work with, and how do you handle them?",
    "kind": "text"
  },
  {
    "id": "work-12",
    "area": "work",
    "depth": 2,
    "text": "Tell me about the last time you took charge of something without being asked.",
    "kind": "text"
  },
  {
    "id": "work-13",
    "area": "work",
    "depth": 3,
    "text": "When have you felt most out of your depth at work or school, and how did you get through it?",
    "kind": "text"
  },
  {
    "id": "work-14",
    "area": "work",
    "depth": 3,
    "text": "If you could restart your career or studies from scratch, what would you do differently?",
    "kind": "text"
  },
  {
    "id": "work-15",
    "area": "work",
    "depth": 3,
    "text": "Beyond paying the bills, what do you want your work to mean?",
    "kind": "text"
  },
  {
    "id": "decisions-01",
    "area": "decisions",
    "depth": 1,
    "text": "In a prize draw you can take 300 for sure, or an 80% chance at 400. Which do you pick?",
    "kind": "choice",
    "options": [
      "300 for sure",
      "80% chance at 400"
    ]
  },
  {
    "id": "decisions-02",
    "area": "decisions",
    "depth": 1,
    "text": "A friend offers a coin-toss bet: heads you win 150, tails you pay them 100. What do you do?",
    "kind": "choice",
    "options": [
      "Take the bet",
      "Pass"
    ]
  },
  {
    "id": "decisions-03",
    "area": "decisions",
    "depth": 1,
    "text": "Someone offers you 100 in cash today, or 130 if you wait three months. Which do you take?",
    "kind": "choice",
    "options": [
      "100 today",
      "130 in three months"
    ]
  },
  {
    "id": "decisions-04",
    "area": "decisions",
    "depth": 1,
    "text": "When you buy something like headphones or a phone, how do you usually choose?",
    "kind": "choice",
    "options": [
      "Research for the best",
      "First good-enough one",
      "Go with a recommendation",
      "Decide on the spot"
    ]
  },
  {
    "id": "decisions-05",
    "area": "decisions",
    "depth": 1,
    "text": "What's the last thing you bought on impulse, and how did you feel about it a week later?",
    "kind": "text"
  },
  {
    "id": "decisions-06",
    "area": "decisions",
    "depth": 1,
    "text": "It's Friday evening and your weekend plans are still completely open. How does that feel, and what do you do about it?",
    "kind": "text"
  },
  {
    "id": "decisions-07",
    "area": "decisions",
    "depth": 2,
    "text": "Walk me through how you made the last decision that really mattered to you, from first doubt to final call.",
    "kind": "text"
  },
  {
    "id": "decisions-08",
    "area": "decisions",
    "depth": 2,
    "text": "When your gut says one thing and the facts say another, which do you usually follow? Give me a real example.",
    "kind": "text"
  },
  {
    "id": "decisions-09",
    "area": "decisions",
    "depth": 2,
    "text": "You bought a concert ticket weeks ago. On the night it's pouring with rain and you're exhausted. What do you do?",
    "kind": "choice",
    "options": [
      "Go anyway",
      "Stay home",
      "Sell or give it away"
    ]
  },
  {
    "id": "decisions-10",
    "area": "decisions",
    "depth": 2,
    "text": "A phone update fixes a flaw that lets hackers into 1 in 100 phones, but the update itself breaks 1 in 200 phones. What do you do?",
    "kind": "choice",
    "options": [
      "Install it",
      "Skip it",
      "Wait and see what others do"
    ]
  },
  {
    "id": "decisions-11",
    "area": "decisions",
    "depth": 2,
    "text": "When you see a surprising claim online, how do you decide whether to believe it?",
    "kind": "text"
  },
  {
    "id": "decisions-12",
    "area": "decisions",
    "depth": 2,
    "text": "A friend put most of their savings into a long-shot bet, and it paid off big. How would you rate that decision, and what are you basing that on?",
    "kind": "text"
  },
  {
    "id": "decisions-13",
    "area": "decisions",
    "depth": 3,
    "text": "What's a decision you made that others thought was wrong but you stand by? What did you see that they didn't?",
    "kind": "text"
  },
  {
    "id": "decisions-14",
    "area": "decisions",
    "depth": 3,
    "text": "What's a risk you took that didn't pay off, and what did you take away from it?",
    "kind": "text"
  },
  {
    "id": "decisions-15",
    "area": "decisions",
    "depth": 3,
    "text": "What's a decision you're putting off right now, and what makes it hard?",
    "kind": "text"
  },
  {
    "id": "emotions-01",
    "area": "emotions",
    "depth": 1,
    "text": "What's a small thing that reliably lifts your mood?",
    "kind": "text"
  },
  {
    "id": "emotions-02",
    "area": "emotions",
    "depth": 1,
    "text": "When did you last feel completely at ease? Where were you, and what were you doing?",
    "kind": "text"
  },
  {
    "id": "emotions-03",
    "area": "emotions",
    "depth": 1,
    "text": "What irritated you most this week, and how did you react?",
    "kind": "text"
  },
  {
    "id": "emotions-04",
    "area": "emotions",
    "depth": 1,
    "text": "When you're stressed, what do the people around you notice first?",
    "kind": "text"
  },
  {
    "id": "emotions-05",
    "area": "emotions",
    "depth": 1,
    "text": "What kind of situation makes you nervous, even when you know it shouldn't?",
    "kind": "text"
  },
  {
    "id": "emotions-06",
    "area": "emotions",
    "depth": 1,
    "text": "When something upsets you, what's the first thing you do?",
    "kind": "text"
  },
  {
    "id": "emotions-07",
    "area": "emotions",
    "depth": 2,
    "text": "Looking back over the past year, how have you been feeling overall, and what's been behind it?",
    "kind": "text"
  },
  {
    "id": "emotions-08",
    "area": "emotions",
    "depth": 2,
    "text": "Tell me about the last time you felt truly grateful. What happened?",
    "kind": "text"
  },
  {
    "id": "emotions-09",
    "area": "emotions",
    "depth": 2,
    "text": "Think of the last time a plan you were excited about fell through. How did you handle the disappointment?",
    "kind": "text"
  },
  {
    "id": "emotions-10",
    "area": "emotions",
    "depth": 2,
    "text": "Most people have nights when their mind won't switch off. What tends to keep yours going?",
    "kind": "text"
  },
  {
    "id": "emotions-11",
    "area": "emotions",
    "depth": 2,
    "text": "Which emotion do you find hardest to show in front of others, and what do you do instead?",
    "kind": "text"
  },
  {
    "id": "emotions-12",
    "area": "emotions",
    "depth": 2,
    "text": "Everyone feels a bit envious now and then. When did you last feel it, and what was it about?",
    "kind": "text"
  },
  {
    "id": "emotions-13",
    "area": "emotions",
    "depth": 3,
    "text": "What reliably moves you to tears, or close to it?",
    "kind": "text"
  },
  {
    "id": "emotions-14",
    "area": "emotions",
    "depth": 3,
    "text": "When does the worst version of you come out, and what does it look like?",
    "kind": "text"
  },
  {
    "id": "emotions-15",
    "area": "emotions",
    "depth": 3,
    "text": "What's a fear you've outgrown, and how did you get past it?",
    "kind": "text"
  },
  {
    "id": "habits-01",
    "area": "habits",
    "depth": 1,
    "text": "Walk me through the first hour of a typical weekday for you.",
    "kind": "text"
  },
  {
    "id": "habits-02",
    "area": "habits",
    "depth": 1,
    "text": "At what time of day is your mind sharpest, and what do you save that time for?",
    "kind": "text"
  },
  {
    "id": "habits-03",
    "area": "habits",
    "depth": 1,
    "text": "Which apps or social platforms take up most of your screen time, and what do you mostly do on them?",
    "kind": "text"
  },
  {
    "id": "habits-04",
    "area": "habits",
    "depth": 1,
    "text": "What did you eat yesterday, and how typical is that for you?",
    "kind": "text"
  },
  {
    "id": "habits-05",
    "area": "habits",
    "depth": 1,
    "text": "Who lives in your home with you, and how does the housework get shared?",
    "kind": "text"
  },
  {
    "id": "habits-06",
    "area": "habits",
    "depth": 1,
    "text": "Which comes closest to how you save money?",
    "kind": "choice",
    "options": [
      "A set amount every month",
      "Whatever is left over",
      "Only for something specific",
      "Not saving right now"
    ]
  },
  {
    "id": "habits-07",
    "area": "habits",
    "depth": 2,
    "text": "How do your weekends usually differ from your weekdays?",
    "kind": "text"
  },
  {
    "id": "habits-08",
    "area": "habits",
    "depth": 2,
    "text": "What do you like about the area where you live, and what would you change?",
    "kind": "text"
  },
  {
    "id": "habits-09",
    "area": "habits",
    "depth": 2,
    "text": "What has changed in your routine over the past few months, and what brought it on?",
    "kind": "text"
  },
  {
    "id": "habits-10",
    "area": "habits",
    "depth": 2,
    "text": "What makes looking after your health easy or hard for you at the moment?",
    "kind": "text"
  },
  {
    "id": "habits-11",
    "area": "habits",
    "depth": 2,
    "text": "When an unexpected bill or expense comes up, what's usually your first move?",
    "kind": "choice",
    "options": [
      "Use savings",
      "Put it on a card",
      "Cut back elsewhere",
      "Ask family or friends"
    ]
  },
  {
    "id": "habits-12",
    "area": "habits",
    "depth": 2,
    "text": "Some people don't drink at all and others enjoy a drink often. How often do you have alcohol these days?",
    "kind": "choice",
    "options": [
      "Never",
      "Rarely",
      "A few times a month",
      "Every week",
      "Most days"
    ]
  },
  {
    "id": "habits-13",
    "area": "habits",
    "depth": 3,
    "text": "Which habit would you most like to break, and what usually sets it off?",
    "kind": "text"
  },
  {
    "id": "habits-14",
    "area": "habits",
    "depth": 3,
    "text": "Where does your time actually go in a typical week, compared with where you'd like it to go?",
    "kind": "text"
  },
  {
    "id": "habits-15",
    "area": "habits",
    "depth": 3,
    "text": "What small daily habit of yours says the most about who you are?",
    "kind": "text"
  },
  {
    "id": "tastes-01",
    "area": "tastes",
    "depth": 1,
    "text": "What's a meal you could eat every week and never get tired of?",
    "kind": "text"
  },
  {
    "id": "tastes-02",
    "area": "tastes",
    "depth": 1,
    "text": "At a restaurant you've never been to, what do you usually order?",
    "kind": "choice",
    "options": [
      "A safe favourite",
      "The most unusual dish",
      "Whatever the staff suggest",
      "What my friends get"
    ]
  },
  {
    "id": "tastes-03",
    "area": "tastes",
    "depth": 1,
    "text": "What song or artist have you had on repeat lately?",
    "kind": "text"
  },
  {
    "id": "tastes-04",
    "area": "tastes",
    "depth": 1,
    "text": "Which kind of holiday sounds best to you right now?",
    "kind": "choice",
    "options": [
      "City break",
      "Beach and rest",
      "Nature or hiking",
      "Road trip",
      "Staying home"
    ]
  },
  {
    "id": "tastes-05",
    "area": "tastes",
    "depth": 1,
    "text": "When it's your pick, what kind of film or series do you go for?",
    "kind": "choice",
    "options": [
      "Comedy",
      "Crime or thriller",
      "Drama",
      "Sci-fi or fantasy",
      "Documentary"
    ]
  },
  {
    "id": "tastes-06",
    "area": "tastes",
    "depth": 1,
    "text": "How would you most like to spend a free evening?",
    "kind": "choice",
    "options": [
      "Out with friends",
      "A quiet night in",
      "Making something",
      "Sport or exercise",
      "Learning something new"
    ]
  },
  {
    "id": "tastes-07",
    "area": "tastes",
    "depth": 2,
    "text": "What's a film, series or book you've gone back to more than once? What keeps pulling you back?",
    "kind": "text"
  },
  {
    "id": "tastes-08",
    "area": "tastes",
    "depth": 2,
    "text": "What's a place you've visited that you still think about? What made it stick?",
    "kind": "text"
  },
  {
    "id": "tastes-09",
    "area": "tastes",
    "depth": 2,
    "text": "What's the best money you've spent in the past year?",
    "kind": "text"
  },
  {
    "id": "tastes-10",
    "area": "tastes",
    "depth": 2,
    "text": "What's a hugely popular thing that you just don't get?",
    "kind": "text"
  },
  {
    "id": "tastes-11",
    "area": "tastes",
    "depth": 2,
    "text": "Describe a home you'd love to live in, in a few details.",
    "kind": "text"
  },
  {
    "id": "tastes-12",
    "area": "tastes",
    "depth": 2,
    "text": "Which writer, artist or creator would you defend to anyone, and what do they get right?",
    "kind": "text"
  },
  {
    "id": "tastes-13",
    "area": "tastes",
    "depth": 3,
    "text": "What piece of music, art or writing shifted how you see something, and how?",
    "kind": "text"
  },
  {
    "id": "tastes-14",
    "area": "tastes",
    "depth": 3,
    "text": "Which of your tastes has changed the most over the years, and what changed it?",
    "kind": "text"
  },
  {
    "id": "tastes-15",
    "area": "tastes",
    "depth": 3,
    "text": "What's something you find beautiful that other people might walk straight past?",
    "kind": "text"
  },
  {
    "id": "voice-01",
    "area": "voice",
    "depth": 1,
    "text": "Write the exact text you'd send a close friend to cancel plans an hour before.",
    "kind": "text"
  },
  {
    "id": "voice-02",
    "area": "voice",
    "depth": 1,
    "text": "A friend texts you: 'I got the job!!' Type your reply exactly as you'd send it.",
    "kind": "text"
  },
  {
    "id": "voice-03",
    "area": "voice",
    "depth": 1,
    "text": "What word or phrase do you use so often that friends would recognise it as yours?",
    "kind": "text"
  },
  {
    "id": "voice-04",
    "area": "voice",
    "depth": 1,
    "text": "Which languages do you use day to day, and which one comes out when you're tired or annoyed?",
    "kind": "text"
  },
  {
    "id": "voice-05",
    "area": "voice",
    "depth": 1,
    "text": "When did you last laugh so hard you couldn't stop? What happened?",
    "kind": "text"
  },
  {
    "id": "voice-06",
    "area": "voice",
    "depth": 1,
    "text": "Write the caption you'd put on a photo from your last weekend, if you posted it.",
    "kind": "text"
  },
  {
    "id": "voice-07",
    "area": "voice",
    "depth": 2,
    "text": "Write a short email asking your manager or teacher for next Friday off.",
    "kind": "text"
  },
  {
    "id": "voice-08",
    "area": "voice",
    "depth": 2,
    "text": "Write the message you'd send a friend who's just had a really bad day.",
    "kind": "text"
  },
  {
    "id": "voice-09",
    "area": "voice",
    "depth": 2,
    "text": "Write a short complaint to a company whose delivery turned up late and broken.",
    "kind": "text"
  },
  {
    "id": "voice-10",
    "area": "voice",
    "depth": 2,
    "text": "Tell me a joke or funny story you've told more than once, the way you'd tell it.",
    "kind": "text"
  },
  {
    "id": "voice-11",
    "area": "voice",
    "depth": 2,
    "text": "How do you tease the people you're closest to? Give me a recent example.",
    "kind": "text"
  },
  {
    "id": "voice-12",
    "area": "voice",
    "depth": 2,
    "text": "Explain something from your work or a hobby to a total beginner, in two sentences.",
    "kind": "text"
  },
  {
    "id": "voice-13",
    "area": "voice",
    "depth": 3,
    "text": "When someone says something you strongly disagree with, what words do you actually use to push back? Give an example.",
    "kind": "text"
  },
  {
    "id": "voice-14",
    "area": "voice",
    "depth": 3,
    "text": "What do people tend to misunderstand about the way you talk or write?",
    "kind": "text"
  },
  {
    "id": "voice-15",
    "area": "voice",
    "depth": 3,
    "text": "Write a short note to your 15-year-old self, in your own words.",
    "kind": "text"
  },
  {
    "id": "growth-01",
    "area": "growth",
    "depth": 1,
    "text": "What three words would your friends use to describe you?",
    "kind": "text"
  },
  {
    "id": "growth-02",
    "area": "growth",
    "depth": 1,
    "text": "Where, or with whom, do you feel most like yourself?",
    "kind": "text"
  },
  {
    "id": "growth-03",
    "area": "growth",
    "depth": 1,
    "text": "What's a compliment you've received that stuck with you?",
    "kind": "text"
  },
  {
    "id": "growth-04",
    "area": "growth",
    "depth": 1,
    "text": "What's a skill or talent of yours that surprises people when they find out?",
    "kind": "text"
  },
  {
    "id": "growth-05",
    "area": "growth",
    "depth": 1,
    "text": "What's one thing you've learned about yourself in the past month?",
    "kind": "text"
  },
  {
    "id": "growth-06",
    "area": "growth",
    "depth": 1,
    "text": "Which of your traits clearly came from a parent or someone who raised you?",
    "kind": "text"
  },
  {
    "id": "growth-07",
    "area": "growth",
    "depth": 2,
    "text": "How are you different now from the person you were five years ago?",
    "kind": "text"
  },
  {
    "id": "growth-08",
    "area": "growth",
    "depth": 2,
    "text": "What's something you used to believe about yourself that turned out to be wrong?",
    "kind": "text"
  },
  {
    "id": "growth-09",
    "area": "growth",
    "depth": 2,
    "text": "How do you act differently at work or school compared with when you're with close friends?",
    "kind": "text"
  },
  {
    "id": "growth-10",
    "area": "growth",
    "depth": 2,
    "text": "What are you actively trying to get better at right now, and how is it going?",
    "kind": "text"
  },
  {
    "id": "growth-11",
    "area": "growth",
    "depth": 2,
    "text": "What's a piece of luck, good or bad, that shaped where you are today?",
    "kind": "text"
  },
  {
    "id": "growth-12",
    "area": "growth",
    "depth": 2,
    "text": "What's a strength of yours that sometimes turns into a weakness?",
    "kind": "text"
  },
  {
    "id": "growth-13",
    "area": "growth",
    "depth": 3,
    "text": "What's a blind spot of yours that people close to you have pointed out?",
    "kind": "text"
  },
  {
    "id": "growth-14",
    "area": "growth",
    "depth": 3,
    "text": "What part of yourself took you the longest to accept?",
    "kind": "text"
  },
  {
    "id": "growth-15",
    "area": "growth",
    "depth": 3,
    "text": "What kind of person are you trying to grow into, and what's your next step towards it?",
    "kind": "text"
  },
  {
    "id": "scenarios-01",
    "area": "scenarios",
    "depth": 1,
    "text": "The dish you're served at a restaurant isn't what you ordered, but it looks fine. What do you do?",
    "kind": "text"
  },
  {
    "id": "scenarios-02",
    "area": "scenarios",
    "depth": 1,
    "text": "A stranger stops you and asks for money to get a bus home. What do you do?",
    "kind": "text"
  },
  {
    "id": "scenarios-03",
    "area": "scenarios",
    "depth": 1,
    "text": "You've been waiting 40 minutes for a friend who isn't answering their phone. What do you do?",
    "kind": "text"
  },
  {
    "id": "scenarios-04",
    "area": "scenarios",
    "depth": 1,
    "text": "Your phone dies in a city you don't know, and you need to get back to where you're staying. What do you do?",
    "kind": "text"
  },
  {
    "id": "scenarios-05",
    "area": "scenarios",
    "depth": 1,
    "text": "Your friends have settled on a weekend plan you think is a bad idea. What do you do?",
    "kind": "text"
  },
  {
    "id": "scenarios-06",
    "area": "scenarios",
    "depth": 1,
    "text": "You're handed 100 in cash and may give any part of it to an anonymous stranger who otherwise gets nothing. How much do you give?",
    "kind": "choice",
    "options": [
      "Nothing",
      "1 to 25",
      "26 to 49",
      "Half",
      "More than half"
    ]
  },
  {
    "id": "scenarios-07",
    "area": "scenarios",
    "depth": 2,
    "text": "A friend asks to borrow a large sum of money and promises to pay it back within six months. What do you do?",
    "kind": "text"
  },
  {
    "id": "scenarios-08",
    "area": "scenarios",
    "depth": 2,
    "text": "In a meeting, a colleague presents your idea as their own. What do you do?",
    "kind": "text"
  },
  {
    "id": "scenarios-09",
    "area": "scenarios",
    "depth": 2,
    "text": "You accidentally scratch a parked car and nobody saw it happen. What do you do?",
    "kind": "text"
  },
  {
    "id": "scenarios-10",
    "area": "scenarios",
    "depth": 2,
    "text": "A stranger is handed 100 in cash and must offer you a share. They offer 20 and keep 80. If you refuse, neither of you gets anything. What do you do?",
    "kind": "choice",
    "options": [
      "Accept the 20",
      "Refuse"
    ]
  },
  {
    "id": "scenarios-11",
    "area": "scenarios",
    "depth": 2,
    "text": "You're given 100. Whatever you send to a stranger is tripled, and they decide how much to send back. How much do you send?",
    "kind": "choice",
    "options": [
      "Nothing",
      "Less than half",
      "About half",
      "More than half",
      "All of it"
    ]
  },
  {
    "id": "scenarios-12",
    "area": "scenarios",
    "depth": 2,
    "text": "Your family expects you home for a big family celebration, but you've already planned a trip with friends for those dates. How do you handle it?",
    "kind": "text"
  },
  {
    "id": "scenarios-13",
    "area": "scenarios",
    "depth": 3,
    "text": "You're offered your dream job abroad, but taking it means leaving the people closest to you behind. What do you do?",
    "kind": "text"
  },
  {
    "id": "scenarios-14",
    "area": "scenarios",
    "depth": 3,
    "text": "A close friend asks you for a glowing job reference, but you don't think they're up to the role. What do you say?",
    "kind": "text"
  },
  {
    "id": "scenarios-15",
    "area": "scenarios",
    "depth": 3,
    "text": "At a party you see a close friend's partner flirting with someone else, and your friend didn't see it. What do you do?",
    "kind": "text"
  }
];
