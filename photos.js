/*
  ✏️  EDIT THIS FILE to add your photos.

  1. Put your pictures in the /photos folder (one subfolder per album works well).
  2. Add an album below for each folder. Only "src" is required for a photo.
     "cover" is optional; otherwise the first photo is the album thumbnail.

  Photos that aren't inside an album are collected into "Camera Roll" at the top.
  This is the same format as the Nokia N8 gallery, so you can copy that
  photos.js and photos/ folder straight over.
*/
window.GALLERY = {
  // Shown in the status bar where iPhones said "SOS only" or the carrier name
  owner: "angelb1tten",

  // What the "+" button opens (Instagram, X, email…). Leave "" to hide it.
  contact: "",

  // Text shown when you tap "Edit". <br> makes a new line.
  about: "Photos from my iPhone 4s.",

  photos: [
    // A single photo (goes into Camera Roll):
    // { src: "photos/IMG_0001.jpg", caption: "Sunset" },

    // An album:
    // {
    //   title: "Trip to Penang",
    //   cover: "photos/penang/01.jpg",
    //   photos: [
    //     { src: "photos/penang/01.jpg", caption: "Ferry" },
    //     { src: "photos/penang/02.jpg" },
    //   ],
    // },
  ],
};
