// Conversation starters, so no circle is ever a blank page.
const PROMPTS = {
	Ascendant: ['What do people get wrong about you in the first five minutes?', 'What do strangers always ask you for?'],
	Sun: ['When do you feel most like yourself?', 'What do you refuse to be bad at?'],
	Moon: ['What do you do when a feeling will not settle?', 'What did home sound like when you were small?'],
	Mars: ['What was the last thing worth arguing about?', 'Do you go quiet or go loud when you are angry?'],
	Mercury: ['Do you think out loud or in silence?', 'What do you explain better than anyone you know?'],
	Jupiter: ['What did you believe at 18 that you still believe?', 'Who taught you something you use every day?'],
	Venus: ['What do you notice first in someone?', 'What is your most defended bad taste?'],
	Saturn: ['What took you longer than everyone else?', 'What rule do you keep even when nobody is looking?'],
	Rahu: ['What do you want that makes no sense on paper?', 'What did you chase, catch, and not enjoy?'],
	Ketu: ['What did you walk away from without regret?', 'What comes so easily that you forget it is a skill?'],
}

export function promptsFor({ bodies }) {
	if (bodies.length === 1) return PROMPTS[bodies[0]]
	return ['Which of these planets runs the show in you?', ...bodies.slice(0, 3).map((id) => PROMPTS[id][0])].slice(0, 3)
}
