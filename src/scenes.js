// -----------------------------------------------------------------------------
// Scene action handlers (manifest `scene_actions`, Gladys 5.1+). Read only:
// `read_box` reads the Internet-Box at once and gives its figures to the next
// steps of the scene (Internet up, devices connected, followed devices
// present). A failure throws an ActionFailure (red in Gladys).
// -----------------------------------------------------------------------------

export const SCENE_ACTIONS = {
  async read_box(hub) {
    return hub.readNow();
  },
};
