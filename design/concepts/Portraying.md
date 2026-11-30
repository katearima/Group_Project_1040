# Portraying

## Purpose

Let each person choose how they are pictured to others: one human emoji, in the gender and
skin tone they pick, on a solid color circle. A portrait stands in for a photo without
revealing what anyone looks like.

## Principle

Keti has no portrait yet, so others see a default picture for her. She picks a woman
technologist with a medium skin tone on a pale blue circle; anyone who reads her portrait
now gets that emoji and color. Later she changes it to a person climbing on orange, which
replaces the first. Bumba tries to use a face with tears of joy, which is not a person, and a
couple with a heart, which is two people; both are refused, and his portrait stays unset.

## Types

```types
external User
  The opaque identity of the person a portrait belongs to.
opaque PortraitEmoji
  One human emoji from the portrait catalogue: a single person shown as a portrait or full body, such as a person, a profession, a gesture like facepalming, or an activity like climbing, in any of its gender forms and skin tones.
opaque PortraitColor
  One color from the portrait palette, written as a hex code such as #cfe0ff.
```

## State

```state
a set of Portraits with
  a unique owner User
  an emoji PortraitEmoji
  a color PortraitColor

Rule: A User has at most one Portrait.
Rule: The portrait catalogue includes only single human figures, shown as a portrait or full body, in every gender form and skin tone the emoji supports; it excludes smileys and other faces that are not people, body parts such as hands, groups such as couples and families, and non-human figures such as zombies and fairies.
Rule: The portrait palette is a fixed list of colors.
Rule: An emoji or color outside the catalogue or palette is invalid, including empty text and the same emoji with an unsupported modifier.
```

## Actions

```actions
setPortrait (user: User, emoji: PortraitEmoji, color: PortraitColor) : returns ()
  where emoji is not in the portrait catalogue or color is not in the portrait palette
  then
    refuses INVALID_PORTRAIT "Choose a person emoji and a color from the picker."
  where emoji is in the portrait catalogue and color is in the portrait palette
  then
    set the Portrait with owner user to emoji and color, creating it if user has none
    returns
```

## Queries

```queries
_getPortrait (user: User) : optional (emoji: PortraitEmoji, color: PortraitColor)
  answers the emoji and color of the Portrait whose owner is user
  answers no row when user has no Portrait, including for an unknown user
```
