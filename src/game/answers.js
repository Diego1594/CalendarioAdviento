// src/game/answers.js
export function validateSequentialInteraction(
  expectedObjectId,
  interactedObjectId,
) {
  if (!expectedObjectId || !interactedObjectId) {
    return {
      isValid: false,
      reason: "invalid_target",
    };
  }

  if (expectedObjectId !== interactedObjectId) {
    return {
      isValid: false,
      reason: "out_of_sequence",
    };
  }

  return {
    isValid: true,
    reason: "ok",
  };
}
