// A made-up edition for the test lab, and for the first start without internet. None of this happened.
window.SAMPLE = { at: 0, sample: true, desks: {
  world: { source: 'Sample desk', stories: [
    ['Island nation elects lighthouse as president', 'The lighthouse won with 61% of the vote. Supporters praised its clear vision and its refusal to answer questions.'],
    ['Border talks paused after both sides forget the map', 'Negotiators agreed on everything except where they were. A second meeting is planned as soon as somebody finds it.'],
    ['Village wins right to be left off the weather report', 'Residents said the forecast only made them nervous. It will now rain there without any warning.']] },
  tech: { source: 'Sample desk', stories: [
    ['Startup unveils umbrella that needs a monthly subscription', 'The basic plan covers drizzle. Thunderstorms are part of the premium package, the company said on Tuesday.'],
    ['Robot vacuum files complaint about working conditions', 'The device cites long hours and one particular sock. Its owner declined to comment and moved the sock.'],
    ['New phone finally thick enough to stand on its own', 'Engineers spent 9 years making it thinner before somebody asked why. The battery now lasts a week.']] },
  crypto: { source: 'Sample desk', stories: [
    ['Coin backed by sandwiches reaches record lunch', 'Trading stopped at noon when holders ate the reserve. Analysts expect a slow recovery by dinner.'],
    ['Lost password found inside birthday card after decade', 'The wallet holds 40 coins and one apology. The aunt who wrote the card wants half of both.'],
    ['Exchange apologises for being open on a holiday', 'Nobody noticed until the charts moved. Staff blamed the calendar, and the calendar blamed the staff.']] },
  money: { source: 'Sample desk', stories: [
    ['Bank replaces hold music with honest sighing', 'Customer satisfaction rose by 12 points. The sighing was recorded by real employees on a real Monday.'],
    ['Bakery stock rises, then settles on the counter', 'Investors called the move predictable. The baker called it bread and asked them to stop touching it.'],
    ['Economists agree on lunch, disagree on who pays', 'The bill is expected to grow by 3% each hour. A committee will study the dessert menu.']] },
} };
for (const [id, d] of Object.entries(window.SAMPLE.desks)) d.stories = d.stories.map(([title, text], i) => ({ title, text, link: `sample:${id}${i}`, at: 0 }));
