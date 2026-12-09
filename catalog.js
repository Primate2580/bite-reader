// Free, public-domain starter library (Project Gutenberg).
// seed.js looks each one up by title/author, so no guessed ID numbers.
// Only the "Poetry" category is split as verse; the rest are read as prose.

export const CATALOG = [
  // ---- Poetry ----
  { category: "Poetry", q: "leaves of grass whitman", title: /^leaves of grass/i, author: /whitman/i },
  { category: "Poetry", q: "dickinson poems", title: /poems/i, author: /dickinson/i },
  { category: "Poetry", q: "rubaiyat omar khayyam", title: /rub[aá]iy[aá]t/i, author: /khayy|fitzgerald/i },
  { category: "Poetry", q: "the prophet gibran", title: /^the prophet/i, author: /gibran/i },
  { category: "Poetry", q: "gitanjali tagore", title: /gitanjali/i, author: /tagore/i },
  { category: "Poetry", q: "shakespeare sonnets", title: /sonnets/i, author: /shakespeare/i },
  { category: "Poetry", q: "songs of innocence and of experience blake", title: /songs of innocence/i, author: /blake/i },
  { category: "Poetry", q: "chicago poems sandburg", title: /chicago poems/i, author: /sandburg/i },
  { category: "Poetry", q: "the weary blues hughes", title: /weary blues/i, author: /hughes/i },
  { category: "Poetry", q: "lyrics of lowly life dunbar", title: /lowly life/i, author: /dunbar/i },
  { category: "Poetry", q: "harlem shadows mckay", title: /harlem shadows/i, author: /mckay/i },
  { category: "Poetry", q: "songs of a sourdough service", title: /sourdough|spell of the yukon/i, author: /service/i },
  { category: "Poetry", q: "the congo and other poems lindsay", title: /congo/i, author: /lindsay/i },
  { category: "Poetry", q: "a book of verses henley", title: /book of verses/i, author: /henley/i },
  { category: "Poetry", q: "spoon river anthology masters", title: /spoon river/i, author: /masters/i },
  { category: "Poetry", q: "poems wilfred owen", title: /poems/i, author: /owen/i },
  { category: "Poetry", q: "the raven poe", title: /raven/i, author: /poe/i },
  { category: "Poetry", q: "sonnets from the portuguese browning", title: /sonnets from the portuguese/i, author: /browning/i },

  // ---- Motivation & self-development ----
  { category: "Motivation", q: "as a man thinketh allen", title: /as a man thinketh/i, author: /allen/i },
  { category: "Motivation", q: "the science of getting rich wattles", title: /science of getting rich/i, author: /wattles/i },
  { category: "Motivation", q: "richest man in babylon clason", title: /richest man in babylon/i, author: /clason/i },
  { category: "Motivation", q: "acres of diamonds conwell", title: /acres of diamonds/i, author: /conwell/i },
  { category: "Motivation", q: "up from slavery washington", title: /up from slavery/i, author: /washington/i },
  { category: "Motivation", q: "essays first series emerson", title: /essays.*first series/i, author: /emerson/i },
  { category: "Motivation", q: "meditations marcus aurelius", title: /meditations/i, author: /aurelius|antoninus/i },
  { category: "Motivation", q: "seneca letters from a stoic", title: /letters from a stoic|moral letters/i, author: /seneca/i },
  { category: "Motivation", q: "walden thoreau", title: /^walden/i, author: /thoreau/i },
  { category: "Motivation", q: "self-help smiles", title: /self-help/i, author: /smiles/i },

  // ---- Spoken word & oratory ----
  { category: "Spoken word & oratory", q: "art of public speaking carnegie", title: /art of public speaking/i, author: /carnegie|esenwein/i },
  { category: "Spoken word & oratory", q: "narrative life frederick douglass", title: /narrative of the life of frederick douglass/i, author: /douglass/i },
  { category: "Spoken word & oratory", q: "narrative of sojourner truth", title: /sojourner truth/i },
  { category: "Spoken word & oratory", q: "lincoln speeches and letters", title: /speeches|letters|writings/i, author: /lincoln/i },
  { category: "Spoken word & oratory", q: "souls of black folk du bois", title: /souls of black folk/i, author: /du bois/i },

  // ---- Storytelling & folklore ----
  { category: "Storytelling", q: "aesop fables", title: /aesop/i },
  { category: "Storytelling", q: "grimms fairy tales", title: /grimm/i, author: /grimm/i },
  { category: "Storytelling", q: "andersen fairy tales", title: /fairy tales/i, author: /andersen/i },
  { category: "Storytelling", q: "how to tell stories to children bryant", title: /tell stories to children/i, author: /bryant/i },
  { category: "Storytelling", q: "west african folk-tales barker", title: /west african folk/i },

  // ---- Poetry craft & analysis ----
  { category: "Poetry craft & analysis", q: "poetics aristotle", title: /poetics/i, author: /aristotle/i },
  { category: "Poetry craft & analysis", q: "a defence of poetry shelley", title: /defen[cs]e of poetry/i, author: /shelley/i },
  { category: "Poetry craft & analysis", q: "apology for poetry sidney", title: /apology for poetry|defen[cs]e of poesy/i, author: /sidney/i },
];

export const kindOf = (category) => (category === "Poetry" ? "poetry" : "prose");

// Picks the first search result (Gutendex sorts by popularity) that matches the entry.
export function pickMatch(entry, results) {
  return results.find(
    (b) =>
      (b.languages || ["en"]).includes("en") &&
      entry.title.test(b.title) &&
      (!entry.author || (b.authors || []).some((a) => entry.author.test(a.name)))
  );
}

export const tidyAuthor = (name) => {
  if (!name || !name.includes(", ")) return name || null;
  const [last, ...rest] = name.split(", ");
  return `${rest.join(" ")} ${last}`.trim();
};
