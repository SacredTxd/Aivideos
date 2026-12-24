// Where the panel of a station lies on a low, wide window. At 480 px and under it stands beside the exhibit
// (see src/ui/station.css), which then has the whole height; a little above that it lies under it and takes half.

/** The window is so low that the panel under the exhibit takes the lower half of the picture. */
export const panelTakesHalf = (): boolean => window.innerHeight > 480 && window.innerHeight < 560;
