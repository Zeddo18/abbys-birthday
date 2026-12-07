export type GalleryMemory = {
  id: string;
  image: string;
  caption: string;
  label: string;
};

export type BottleNote = {
  id: number;
  title: string;
  message: string;
  color: string;
  symbol: string;
};

export const birthdayConfig = {
  herName: "Abby",
  myName: "[YOUR NAME]",
  openingLine: "I have something for you...",
  birthdayHeadline: "HAPPY BIRTHDAY, ABBY!",
  birthdaySubheading: "Today is all about you!",
  birthdayIntroduction:
    "A little birthday world made just for you — with tiny surprises, warm wishes, and seven months of us tucked inside.",
  birthdayWish:
    "May this new year bring you gentle days, brave beginnings, happy surprises, and so many reasons to smile.",
  relationshipHeading: "7 Months of Us",
  relationshipIntro:
    "Seven months of getting to know each other, choosing each other, and building something special across the distance. Our story is still unfolding, and I wouldn't want to rush the pages.",
  letterHeading: "Something I Want You to Know...",
  letterParagraphs: [
    "Happy birthday, Abby. I wish I could be there beside you today to celebrate, but for now, I hope this little corner of the internet can make the distance feel a little smaller.",
    "Even though our story has started online and we haven't met in person yet, you've become someone very special to me. Seven months may sound like a small number, but it holds a lot of meaning to me.",
    "I’m grateful that our paths crossed. I hope today reminds you how appreciated you are, how much you deserve good things, and how many beautiful possibilities are still ahead of you.",
    "I’m looking forward to the day when we can finally meet and make memories beyond a screen. Until then, please know that I’m cheering for you from here — today, on your birthday, and in all the ordinary days too."
  ],
  letterClosing: "Happy Birthday, Abby.",
  senderSignature: "Zeddo",
  bottleHeading: "Little Notes, Just for You",
  bottleSubtitle: "Because one birthday message isn't enough.",
  bottleNotes: [
    { id: 1, title: "Something I appreciate", message: "I appreciate that we're building something meaningful even with miles between us. Thank you for being part of these seven months.", color: "#F5D9A8", symbol: "♡" },
    { id: 2, title: "A little smile", message: "If this note made you smile, then it has already done its job. Consider this a tiny screen-sized dose of birthday happiness.", color: "#E9A0B2", symbol: "✿" },
    { id: 3, title: "Us, in one sentence", message: "Seven months, two screens, one connection, and so many more pages left to write.", color: "#D9E4C2", symbol: "✧" },
    { id: 4, title: "Birthday rule", message: "Official birthday rule: you are allowed to be extra dramatic today. It is written in the very serious birthday constitution.", color: "#F4C7B9", symbol: "★" },
    { id: 5, title: "A little reminder", message: "Even with miles between us, I hope you know you are appreciated and celebrated today. You deserve a day full of little reasons to smile.", color: "#E7D8F1", symbol: "☁" },
    { id: 6, title: "Something I admire", message: "I admire the person you are and the things that make you uniquely you. I hope you never forget that you deserve to be celebrated.", color: "#F3E5A8", symbol: "❀" },
    { id: 7, title: "What I'm looking forward to", message: "One day, I hope we get to celebrate a birthday in the same place, without a screen between us. Until then, here's a little preview of that hug.", color: "#D8E7E8", symbol: "♡" },
    { id: 8, title: "A birthday wish", message: "I hope this year is kind to you. May you find new reasons to laugh, people who support you, and moments that make you feel proud of yourself.", color: "#F1C9D5", symbol: "✦" }
  ] satisfies BottleNote[],
  hugHeading: "A Little Virtual Hug",
  hugPrompt: "Since I can't give you a hug through the screen...",
  hugMessage:
    "Sending you the biggest virtual hug, Abby. Imagine it lasting a little longer than usual. Happy birthday. ♡",
  meetHeading: "Until We Finally Meet",
  meetMessage:
    "Somewhere ahead of us is a day when the distance becomes a little story we tell. No countdown and no made-up date — just something lovely to look forward to, one day at a time.",
  finalHeading: "Wait, Abby... one last thing!",
  finalMessage: [
    "Happy Birthday, Abby! ♡",
    "I hope your day is as wonderful as you are.",
    "Thank you for being part of my life. Here's to seven months of us and all the beautiful memories still waiting for us.",
    "Until the day we finally meet..."
  ],
  videos: [
    { id: "memory-aug-01-2026", src: "/videos/memories/memory-aug-01-2026.mp4", label: "A memory from August", caption: "A little moment worth replaying." },
    { id: "memory-sep-25-2026", src: "/videos/memories/memory-sep-25-2026.mp4", label: "A memory from September", caption: "Keeping this moment close." },
    { id: "sky-moment-short", src: "/videos/memories/sky-moment-short.mp4", label: "A little Sky moment", caption: "One more adventure together." }
  ],
  music: {
    title: "Until I Found You",
    artist: "Stephen Sanchez"
  },
  musicAudioPath: "/audio/until-i-found-you.mp3",
  musicLink: "https://open.spotify.com/track/1JoTjzRF0z2nuuIB7S6gLL",
  gallery: [
    { id: "sky-hug", image: "/images/memories/sky-hug.webp", caption: "A little Sky moment worth keeping close.", label: "A Sky hug" },
    { id: "sky-starry-night", image: "/images/memories/sky-starry-night.webp", caption: "Under a sky full of stars.", label: "Starry night" },
    { id: "sky-flight", image: "/images/memories/sky-flight.webp", caption: "One more adventure together in the clouds.", label: "Flying together" },
    { id: "abby-childhood", image: "/images/memories/abby-childhood.webp", caption: "A little look back at younger Abby.", label: "Childhood memory" },
    { id: "abby-beach", image: "/images/memories/abby-beach.webp", caption: "A moment by the water.", label: "Beach memory" },
    { id: "abby-cowboy", image: "/images/memories/abby-cowboy.webp", caption: "A favorite outfit and a confident moment.", label: "Cowboy look" },
    { id: "abby-selfie-cat", image: "/images/memories/abby-selfie-cat.webp", caption: "A selfie with a little furry cameo.", label: "A selfie together" }
  ] satisfies GalleryMemory[]
} as const;
