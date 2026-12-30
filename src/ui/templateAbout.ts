/*
 * The template page's words: one plain description for every template offered on Home, with what "More like this" weighs
 * (moreLike.ts): two themes, the look and the form. The texts are the spec's (docs/team/features/template-page.md, section 7).
 * The build fails (scripts/template-words.mjs) when an offered template has no entry, a text is over 150 characters, or an id
 * here is not offered. Endings (last photo, price, year) are not promised: short posts may not have them. English only.
 */
export type Theme = 'trip' | 'friends' | 'food' | 'wedding' | 'family' | 'birthday' | 'quiet' | 'shop' | 'home' | 'love' | 'year' | 'festive' | 'me';
export type Look = 'light' | 'dark' | 'colour';
export type Form = 'full' | 'grid' | 'shape' | 'film' | 'prints' | 'small' | 'words';
export type About = {
  text: string;
  /** Main theme, then the second one ('any': none). */
  themes: [Theme, Theme | 'any'];
  look: Look;
  form: Form;
};

const a = (main: Theme, second: Theme | 'any', look: Look, form: Form, text: string): About => ({ text, themes: [main, second], look, form });

export const ABOUT: Record<string, About> = {
  'd-till-the-lights': a('trip', 'friends', 'light', 'full', 'The background changes slowly as you swipe, like the sky from morning to evening. Good for one long day out.'),
  'd-what-we-ate': a('food', 'trip', 'light', 'grid', 'Food photos in a tight grid with thin white lines. Good for a whole trip of meals.'),
  'd-the-night-before': a('wedding', 'family', 'colour', 'shape', 'Tall photos on deep green, some in arches, some running into the next slide. Made for a mehndi or sangeet night.'),
  'd-roll-3': a('trip', 'friends', 'dark', 'film', 'Photos on black with small orange lettering, like a roll of film. Good for trips and everyday photos.'),
  'd-everyone-stayed': a('friends', 'birthday', 'dark', 'prints', 'Tilted prints with white edges on warm brown, like photos left on a table. Good for a night with friends.'),
  'd-in-the-car': a('trip', 'friends', 'light', 'full', 'Big photos on pale blue, with tiny lines of talk between two people. Good for a road trip.'),
  'd-still-up': a('friends', 'trip', 'dark', 'shape', 'Photos in big and small circles on black. Good for a night that went late.'),
  'd-nothing-planned': a('quiet', 'any', 'light', 'small', 'Small photos with lots of empty white space. Good for slow, quiet days.'),
  'd-closer': a('friends', 'love', 'dark', 'small', 'Starts with a tiny photo on dark red and moves to bigger ones as you swipe. Good for a day with your people.'),
  'd-out-all-day': a('trip', 'friends', 'light', 'full', 'One wide view runs behind the slides, with your photos on top. Good for the beach, hills or a day out.'),
  'd-just-one-photo-b': a('friends', 'family', 'dark', 'prints', 'Photos in yellow frames with small jokes like "or this one". For when you couldn\'t pick just one.'),
  'd-dabba': a('food', 'shop', 'light', 'shape', 'Round dishes seen from above, with the day and the menu beside them. For home cooks and tiffins.'),
  'd-new-keys-b': a('home', 'family', 'light', 'grid', 'Photos set into a pale blue house plan, with the name of each room. For a new home.'),
  'd-two-cities-d': a('love', 'family', 'colour', 'full', 'Two places, one above the other, in pale and dark blue. For people who live apart.'),
  'd-window-seat-c': a('trip', 'quiet', 'dark', 'shape', 'Every photo sits in a train window on black, with a small word under it. For train and bus journeys.'),
  'd-one-long-sentence-c': a('home', 'love', 'light', 'full', 'A few big words on soft yellow that carry on from slide to slide. For moving in, or a story you tell slowly.'),
  'd-hold-my-hand-b': a('family', 'love', 'light', 'small', 'Black and white photos that get bigger slide by slide, with small typed words. For a child growing up.'),
  'd-since-1987-b': a('shop', 'family', 'colour', 'full', 'A thin gold line runs around the slides on dark green, with gold lettering. For a family shop or a craft.'),
  'd-didi-ki-shaadi': a('wedding', 'family', 'colour', 'prints', 'Prints on yellow, pink and maroon, with the names of the ceremonies. For a whole wedding in one post.'),
  'd-sea-line-b': a('trip', 'quiet', 'dark', 'small', 'Photos stand on one line that runs through every slide, with small times and captions. For a day by the sea.'),
  'd-december-kept-b': a('year', 'friends', 'colour', 'prints', 'A month in prints, with big numbers for the weeks. For many photos from one month.'),
  'd-her-hands-b': a('family', 'love', 'light', 'small', 'A few photos and a few soft words on peach. For your mother, your grandmother, or anyone you miss.'),
  'd-two-days-udaipur-b': a('trip', 'friends', 'dark', 'prints', 'Taped prints and handwritten notes on dark green. For a short trip.'),
  'd-six-yards': a('shop', 'wedding', 'light', 'full', 'Clean white pages with colour blocks and page numbers, like a lookbook. For clothes, sarees and cloth.'),
  'w5-album': a('year', 'trip', 'light', 'prints', 'Taped prints and handwritten notes on light squared paper, like an album. Holds a lot of photos.'),
  'w5-torn': a('trip', 'friends', 'light', 'prints', 'Photos with torn paper edges, big and small. Good for a mix of days, people and places.'),
  'w5-ribbon': a('friends', 'year', 'light', 'prints', 'Instant prints along one red ribbon that runs from slide to slide. Good for many small moments.'),
  'w5-magazine': a('quiet', 'year', 'light', 'grid', 'Your photos as white magazine pages, with short headlines and page numbers. Good for a trip or a month.'),
  'w5-gutter': a('year', 'trip', 'light', 'grid', 'A clean photo grid with white lines that carry on from slide to slide. Very few words.'),
  'w5-over': a('friends', 'trip', 'dark', 'prints', 'Small prints laid on top of big full photos. Good when you have both views and close-ups.'),
  'w5-over-b': a('friends', 'trip', 'dark', 'prints', 'Small prints laid on top of big full photos. Good when you have both views and close-ups.'),
  'w5-contact': a('friends', 'trip', 'dark', 'film', 'Big and small photos on black, like a sheet of film, with a favourite marked.'),
  'w5-white-room': a('quiet', 'family', 'light', 'small', 'Your photos framed on a pale wall with small labels, like a gallery.'),
  'w5-long-view': a('trip', 'quiet', 'dark', 'grid', 'Big photos from edge to edge with thin white lines and very few words. Good for hills, sea and roads.'),
  'w5-long-view-b': a('trip', 'quiet', 'dark', 'grid', 'Big photos from edge to edge with thin white lines and very few words. Good for hills, sea and roads.'),
  'w5-inset': a('trip', 'friends', 'dark', 'prints', 'Bright prints on top of dark photos, some crossing into the next slide.'),
  'w5-inset-b': a('trip', 'friends', 'dark', 'prints', 'Bright prints on top of dark photos, some crossing into the next slide.'),
  'w3-wrapped12': a('year', 'any', 'light', 'grid', 'A photo for each month, and a page with all twelve at the end. For the year you had.'),
  'w3-threelights': a('festive', 'family', 'light', 'full', 'A cover, then a page each in saffron, white and green with one photo. The big words are in Hindi. For Republic Day.'),
  'w1-birthday': a('birthday', 'friends', 'colour', 'prints', 'A big age, a photo in an arch, a few prints, and a last page asking for wishes.'),
  'w1-scrapbook': a('trip', 'friends', 'light', 'prints', 'One page with three prints, some handwriting, and a tag for the place and date.'),
  'w1-festive': a('festive', 'family', 'dark', 'shape', 'A photo in a golden arch, with the festival, the date and your wish.'),
  dump: a('friends', 'trip', 'light', 'prints', 'A story with taped instant prints on paper and handwritten notes. For a week or a trip.'),
  booth: a('friends', 'love', 'colour', 'film', 'A story with four photos in a photo-booth strip, on pink with hearts.'),
  ticket: a('trip', 'any', 'dark', 'words', 'A story that looks like a boarding pass, with your route, date and seat.'),
  bestie: a('love', 'friends', 'colour', 'prints', 'A story with two torn photos and small labels on pink. For you and your best friend or partner.'),
  cover: a('me', 'any', 'dark', 'full', 'A story that looks like a magazine cover, with one photo and one big word.'),
  birthday: a('birthday', 'me', 'colour', 'shape', 'A story with one photo in an oval over a big age, on purple.'),
  split: a('love', 'family', 'light', 'full', 'A story with two photos, one above the other, marked then and now.'),
  puzzle: a('me', 'friends', 'colour', 'full', 'One photo cut into 3, 6 or 9 posts that make one big picture on your profile.'),
  'd-sold-by-noon': a('shop', 'any', 'dark', 'full', 'Photos of your work on dark blue with small times, like a diary. For showing how your things are made.'),
  'w0-tips': a('shop', 'any', 'colour', 'words', 'One tip on each slide, on a yellow note with a big number. For advice people will want to save.'),
  'w1-beforeafter': a('shop', 'any', 'dark', 'full', 'Two photos side by side, marked before and after, and how to order.'),
  catalogue: a('shop', 'any', 'colour', 'full', 'Four slides: the product, a closer look, the price, and how to order.'),
  drop: a('shop', 'any', 'colour', 'full', 'A story for something new: the product, its price in a burst, and how to order.'),
  dayinlife: a('shop', 'me', 'light', 'words', 'A story of your day as a timeline, with a time and a small photo for each part.'),
};
