# Portraying

## Purpose

Let each person choose how they are pictured to others: a professional head-and-shoulders
figure, in the hairstyle, accessory, and color they pick. A portrait stands in for a photo
without revealing what anyone looks like, and it never shows a skin tone.

## Principle

Keti has no portrait yet, so others see a default picture for her. She picks curly hair with
glasses on blue; anyone who reads her portrait now gets that figure and color. Later she
changes it to a bun on orange, which replaces the first. Bumba tries to use a figure that is
not in the catalogue, and a color that is not in the palette; both are refused, and his
portrait stays unset.

## Types

```types
external User
  The opaque identity of the person a portrait belongs to.
opaque PortraitFigure
  One figure from the figure catalogue: a hairstyle such as curly, optionally with glasses, written as an id such as curly or curly+glasses.
opaque PortraitColor
  One color from the portrait palette, written as a hex code such as #1f3fbf.
```

## State

```state
a set of Portraits with
  a unique owner User
  a figure PortraitFigure
  a color PortraitColor

Rule: A User has at most one Portrait.
Rule: The figure catalogue is a fixed list of hairstyles, each with and without glasses; every figure is one person drawn head and shoulders, and none carries a skin tone.
Rule: The portrait palette is a fixed list of colors, none of them a skin tone.
Rule: A figure or color outside the catalogue or palette is invalid, including empty text.
```

## Actions

```actions
setPortrait (user: User, figure: PortraitFigure, color: PortraitColor) : returns ()
  where figure is not in the figure catalogue or color is not in the portrait palette
  then
    refuses INVALID_PORTRAIT "Choose a figure and a color from the picker."
  where figure is in the figure catalogue and color is in the portrait palette
  then
    set the Portrait with owner user to figure and color, creating it if user has none
    returns
```

## Queries

```queries
_getPortrait (user: User) : optional (figure: PortraitFigure, color: PortraitColor)
  answers the figure and color of the Portrait whose owner is user
  answers no row when user has no Portrait, including for an unknown user
```
