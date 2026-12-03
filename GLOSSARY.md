# Muse Inventory

Muse Event Management's record of what it owns, where it is, and which Events it goes to.

## Catalog

**Item**:
An Inventory Item or a Gift: anything Muse counts and keeps at a Location.
_Avoid_: Inventory (for both), product, asset

**Catalog**:
Every Item that isn't Archived.
_Avoid_: Inventory (for the Catalog), stock list

**Inventory Item**:
A kind of reusable thing Muse sends to Events again and again (chalkboards, cornhole sets), counted rather than tracked unit by unit.
_Avoid_: Asset, equipment, product

**Gift**:
A kind of thing Muse gives away at Events, gone once Given Away; each size is its own Gift ("Nano Puff jacket – M"). Never an Inventory Item.
_Avoid_: Swag, giveaway, consumable, one-off gift, custom gift

**Category**:
A named group of Inventory Items, such as Furniture or Vases & Vessels. Gifts have none.
_Avoid_: Tag, type, collection

**Unit Price**:
The MSRP of one of an Item, never of all of it.
_Avoid_: Price (unqualified), value, cost

**SKU**:
An optional code for a kind of Item, never for one physical unit.

**Description**:
Free text about an Item: what it is, what a set includes (a cornhole set's boards and bags, still one Item), and its condition.
_Avoid_: Contents, notes, kit, bundle, components

**Item Photo**:
The one Catalog picture of an Item, showing what it looks like.
_Avoid_: Image, thumbnail, catalog photo

**Past-use Photo**:
A photo of an Item as it was used, optionally at a named Event, kept on the Item to help plan next time.
_Avoid_: Event Photo, gallery photo, setup photo

**Unassigned**:
An Item with no Location, or an Inventory Item with no Category; always said with which.

## Stock

**Location**:
A place where Muse keeps Items: a warehouse, a storage unit, someone's garage. Each Item sits at one.
_Avoid_: Storage location, warehouse (unless it is literally one)

**Stock**:
The things themselves of one Item, at its Location ("no Stock", "its Stock moves to the Garage"); never a number.
_Avoid_: Quantity (unqualified), inventory level

**Count**:
How many of one Item Muse has ("Count 24"); the only number for it.
_Avoid_: Owned, total quantity, quantity (unqualified)

**Starting Stock**:
The Count an Item is given when first added to the Catalog; its first History entry.
_Avoid_: Opening balance, initial import

**Adjustment**:
A change to an Item's Stock outside any Event, always with a reason: Purchased, Found, Lost, Damaged, Recount or Given away.
_Avoid_: Correction, edit, write-off

**Transfer**:
Moving all of an Item's Stock to another Location by changing its Location.
_Avoid_: Move, relocation

**Given Away**:
Gifts that went to people and will not come back: an Event's Gift Lines once it ends, or a Given away Adjustment.
_Avoid_: Consumed, used, completed

**Automatic**:
Who the giveaways made the day after an Event ends are by; not a User.

**History**:
The permanent record of every change to an Item's Stock, with who, when and why; mistakes are fixed by a correcting entry, never by editing one.
_Avoid_: Stock History, audit log, activity feed

**Activity**:
Every change anyone made to Muse's data, one short sentence each, newest first; unlike History, it spans the whole app.
_Avoid_: Audit log, activity feed, change log, History (for this)

**Archived**:
An Item or Client retired from use: hidden from the Catalog and pickers but kept, until an Admin unarchives it.
_Avoid_: Retired, deleted, inactive

**Deleted**:
Permanently removed; past records still show its name.
_Avoid_: Archived (for this)

## Events

**Client**:
A company or person Muse plans Events for (Ivorypeak, Birchline).
_Avoid_: Company, customer, account

**Event**:
One engagement Muse runs for a Client, with a name and, once known, its P&L Code, Venue and dates.
_Avoid_: Job, project, show

**P&L Code**:
Muse's financial identifier for an Event ("BRL Cove 26"); not its name.
_Avoid_: P&L name, event code, event name

**Venue**:
Where an Event takes place (a hotel, a client's office), as free text; never a Location.
_Avoid_: Event location, location (for an Event)

**Line**:
One row of what an Event needs: a Reservation or a Borrowed Item. A Gift Line is a Reservation of a Gift.
_Avoid_: Pull List, packing list, checklist, manifest

**Inventory**:
The Lines of an Event that are Inventory Items and Borrowed Items, as against its Gifts.
_Avoid_: Inventory for every Item, or for the Catalog

**Reservation**:
An Event's hold on a count of one Item; it names no Location.
_Avoid_: Booking, request, allocation

**Borrowed Item**:
A thing Muse doesn't own, borrowed for one Event and entered by hand as a Line; never in the Catalog.
_Avoid_: Rental, one-off inventory, external item, non-inventory

**Print list**:
A paper copy of everything an Event needs, by Location; the Lines stay the record.
_Avoid_: Pull Sheet, packing list, manifest

**Hold Window**:
The days an Event's Inventory Item Reservations hold: its start and end dates, both counting.
_Avoid_: Booking period, Out Date, Return Date

**Available**:
How many of an Item an Event could still reserve: its Count less what other Events hold: on the busiest day of the Hold Window for an Inventory Item, and until Given Away for a Gift.

**Shortage**:
When Events hold more of an Item than its Count; flagged, never blocked.
_Avoid_: Conflict, overbooking error

**Acknowledged**:
A Shortage an Admin has accepted, with a note on how it will be covered.

**Cancelled**:
An Event that fell through: kept for the record, its Reservations released.
_Avoid_: Deleted

**Show**:
An entry on Muse's Shows list in Microsoft 365, seen read-only in Muse Inventory; never an Event.
_Avoid_: Event (for this)

## People

**User**:
Anyone with access to Muse Inventory: an Admin or a Member.
_Avoid_: Person, staff, team member

**Admin**:
A User who also keeps the Catalog, Locations and Categories, and manages other Users.

**Member**:
A User who isn't an Admin.
_Avoid_: User (for this), staff, viewer

**Deactivated**:
A User whose access an Admin has turned off; their name stays on past records.
_Avoid_: Banned, suspended

**AI Connection**:
A User's own AI app linked to Muse Inventory, acting as them.
_Avoid_: Agent, bot, assistant, integration
