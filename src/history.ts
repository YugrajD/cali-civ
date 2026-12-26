/** Public offices and documented affiliations. Scenario offices live in politics.ts. */
export const historical = [
  {
    id: "P000197",
    name: "Nancy Patricia Pelosi",
    short: "Nancy Pelosi",
    born: "1940-03-26",
    party: "Democratic",
    offices:
      "U.S. representative for San Francisco · Speaker of the U.S. House (2007–2011, 2019–2023)",
    bio: "Pelosi began representing San Francisco in Congress in 1987 and became the first woman elected Speaker of the House in 2007.",
  },
  {
    id: "C001059",
    name: "James Manuel Costa",
    short: "Jim Costa",
    born: "1952-04-13",
    party: "Democratic",
    offices: "California Assembly · California Senate · U.S. House",
    bio: "Born in Fresno, Costa served in the California legislature before representing the San Joaquin Valley in Congress.",
  },
  {
    id: "S001150",
    name: "Adam Bennett Schiff",
    short: "Adam Schiff",
    born: "1960-06-22",
    party: "Democratic",
    offices: "California Senate · U.S. representative · U.S. senator",
    bio: "Schiff represented parts of Los Angeles County in the U.S. House for more than two decades before entering the U.S. Senate.",
  },
  {
    id: "P000608",
    name: "Scott Harvey Peters",
    short: "Scott Peters",
    born: "1958-06-17",
    party: "Democratic",
    offices:
      "San Diego City Council · San Diego Unified Port District commission · U.S. House",
    bio: "Peters served on the San Diego City Council and the port commission before joining the U.S. House in 2013.",
  },
  {
    id: "H001068",
    name: "Jared William Huffman",
    short: "Jared Huffman",
    born: "1964-02-18",
    party: "Democratic",
    offices:
      "California Assembly · U.S. representative for California’s North Coast",
    bio: "A former California assemblymember, Huffman represented the North Coast, including Humboldt and Del Norte counties, in Congress.",
  },
  {
    id: "A000369",
    name: "Mark Eugene Amodei",
    short: "Mark Amodei",
    born: "1958-06-12",
    party: "Republican",
    offices: "Nevada Assembly · Nevada Senate · U.S. House",
    bio: "Amodei served in both houses of the Nevada legislature and entered Congress in 2011 representing northern Nevada, including Reno.",
  },
  {
    id: "T000468",
    name: "Alice Costandina Titus",
    short: "Dina Titus",
    born: "1950-05-23",
    party: "Democratic",
    offices: "Nevada Senate · U.S. representative for the Las Vegas area",
    bio: "Titus taught political science at the University of Nevada, Las Vegas, and served in the Nevada Senate before entering Congress.",
  },
  {
    id: "B000668",
    name: "Cliff Stewart Bentz",
    short: "Cliff Bentz",
    born: "1952-01-12",
    party: "Republican",
    offices: "Oregon House · Oregon Senate · U.S. House",
    bio: "Bentz served in both chambers of the Oregon legislature. His congressional district includes Medford and much of southern and eastern Oregon.",
  },
  {
    id: "S001211",
    name: "Gregory John Stanton",
    short: "Greg Stanton",
    born: "1970-03-08",
    party: "Democratic",
    offices: "Phoenix City Council · Mayor of Phoenix (2012–2018) · U.S. House",
    bio: "Stanton served on the Phoenix City Council and as mayor before taking office in Congress in 2019.",
  },
];

export const portraitSources = Object.fromEntries(
  historical.map(({ id }) => {
    const original = [
      "B000668",
      "H001068",
      "P000197",
      "P000608",
      "S001211",
    ].includes(id);
    return [
      id,
      {
        asset: "/portraits/" + id + ".webp",
        source:
          "https://raw.githubusercontent.com/unitedstates/images/gh-pages/congress/" +
          (original ? "original/" : "225x275/") +
          id +
          ".jpg",
        credit:
          id === "S001211"
            ? "Eric Connolly, U.S. House Office of Photography"
            : "U.S. congressional portrait",
      },
    ];
  }),
);
export const profileUrl = (id: string) =>
  "https://bioguide.congress.gov/search/bio/" + id;
