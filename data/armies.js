// Syrrhēxis army data. Edit the values below; keep the first line as is.
window.NHB_DATA = {
  "meta": {
    "version": "0.57.0",
    "synced": "2026-12-28",
    "sources": {
      "Hittite Empire Army": "1aqMPs2Pi5car6pUzcuWmHXArGss_RZdkgATe5OsbVrw",
      "Achaemenid Persia Army": "1hdxpY5jUEu8OthLoyHbMcwjkEKV4eRC4tXijL7JVfDo",
      "Classical Greek Army": "1BUBl-gO0YafmrCJfNGqbFdqRxZeiNY9I9MNKAoba0vA",
      "Aztec Empire": "12noIQ0WgjsegrjLU29fVc4S2WrwG_o-jPZjbFQGhtp0",
      "Rulebook": "1tvn1uBqGOZn7Pl0J9rnmLn1HmIgHXGNTkLf1ieOjQ7o",
      "Imperial Roman Army": "14dX5ecHdMNlfWm32rendILQWMlW2It7TxS3Bn89E_dc",
      "Supplemental Mercenaries": "1oN0n_AQu4VIO-QcwFPHcK8ezs-0dSBv3L8UV0jXVt-M"
    }
  },
  "armies": [
    {
      "id": "sumer",
      "name": "Sumerian City-States",
      "units": [
        {
          "id": "eren",
          "name": "Eren",
          "type": "Warrior",
          "desc": "shieldbearers and spearmen",
          "move": 6,
          "training": 5,
          "points": 13,
          "comps": [
            [
              4,
              4
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Šukur"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "mixed": {
            "front": {
              "label": "1st Rank",
              "w": [],
              "shield": "Heavy Shield"
            },
            "rest": {
              "label": "Other ranks",
              "w": [
                "Šukur"
              ],
              "shield": null
            }
          },
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  4
                ],
                [
                  "Standard Bearer",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Rear Captain",
                  7
                ]
              ]
            }
          ],
          "rules": [
            "Mixed Unit",
            "Shieldwall"
          ],
          "custom": {
            "Guru": "Attacks against this unit from its front arc use the 1st Rank's Armor; attacks from its flanks or rear use the Armor of the other ranks. When this unit enters Half Strength, it removes models from its front rank first, working backward, instead of from its rear rank. A unit loses Shieldwall while none of its models carry a Shield or Heavy Shield. The front rank makes no Melee attacks, so it counts as a rank not contributing attacks for Collision. After Half Strength removes the front rank, the next rank still does not count as a front rank for attacks."
          },
          "weapons": {
            "Šukur": [
              "8",
              "6",
              "6",
              "Reach (1)"
            ]
          },
          "frontArcArmor": true
        },
        {
          "id": "sub-lugal",
          "name": "Šub-lugal",
          "type": "Warrior",
          "desc": "studded cape spearmen",
          "move": 6,
          "training": 6,
          "points": 16,
          "comps": [
            [
              4,
              4
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Šukur"
          ],
          "gear": [],
          "body": "Gú-è",
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  5
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  8
                ],
                [
                  "Standard Bearer",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Guard"
          ],
          "armors": {
            "Gú-è": {
              "v": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 7 or greater"
            }
          },
          "weapons": {
            "Šukur": [
              "8",
              "6",
              "6",
              "Reach (1)"
            ]
          }
        },
        {
          "id": "aga-us",
          "name": "Aga-ús Retinue",
          "type": "Warrior",
          "desc": "royal axe guard",
          "move": 5,
          "training": 8,
          "points": 19,
          "comps": [
            [
              1,
              5
            ]
          ],
          "equip": [
            "Ha-zi-in"
          ],
          "gear": [
            "Gír"
          ],
          "body": "Gú-è",
          "shield": null,
          "opts": [
            {
              "label": "Loadout",
              "kind": "swap",
              "choices": [
                {
                  "name": "Ha-zi-in axe, Gír dagger and Gú-è cape",
                  "w": [
                    "Ha-zi-in"
                  ],
                  "c": 0
                },
                {
                  "name": "Heavy Shield and no weapons (gains Shieldwall)",
                  "w": [],
                  "gear": [],
                  "body": null,
                  "shield": "Heavy Shield",
                  "addRules": [
                    "Shieldwall"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lord",
                  27
                ],
                [
                  "Commander",
                  56
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Army Standard Bearer",
                  40
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  21
                ]
              ]
            }
          ],
          "rules": [
            "Guard"
          ],
          "armors": {
            "Gú-è": {
              "v": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 7 or greater"
            }
          },
          "weapons": {
            "Ha-zi-in": [
              "4",
              "5",
              "5",
              "Cleaving Blade (4)"
            ],
            "Gír": [
              "1",
              "8",
              "5",
              ""
            ]
          }
        },
        {
          "id": "gurus",
          "name": "Guruš",
          "type": "Warrior",
          "desc": "simple levy warriors",
          "move": 6,
          "training": 4,
          "points": 8,
          "comps": [
            [
              4,
              6
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Tukul"
          ],
          "gear": [
            "Gír"
          ],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Tukul mace",
                  "w": [
                    "Tukul"
                  ],
                  "c": 0
                },
                {
                  "name": "Ilar throwsticks",
                  "w": [
                    "Ilar"
                  ],
                  "c": 1
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Taskmaster",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Lead Captain",
                  4
                ]
              ]
            }
          ],
          "rules": [
            "Levy"
          ],
          "weapons": {
            "Tukul": [
              "3",
              "3",
              "4",
              "Sunder (2)"
            ],
            "Ilar": [
              "6”",
              "4",
              "4",
              "Throwing Weapon"
            ],
            "Gír": [
              "1",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "lu-gespan",
          "name": "Lú-ĝešpan",
          "type": "Light Warrior",
          "desc": "Akkadian and Elamite archers",
          "move": 7,
          "training": 5,
          "points": 16,
          "comps": [
            [
              4,
              4
            ],
            [
              2,
              6
            ]
          ],
          "equip": [
            "Ĝešpan"
          ],
          "gear": [
            "Gír"
          ],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Ĝešpan bow",
                  "w": [
                    "Ĝešpan"
                  ],
                  "c": 0
                },
                {
                  "name": "Qaštum composite bow",
                  "w": [
                    "Qaštum"
                  ],
                  "c": 1
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Volleymaster",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Ĝešpan": [
              "24”",
              "5",
              "4",
              "Direct Fire"
            ],
            "Qaštum": [
              "24”",
              "5",
              "4",
              "Recurve Bow, Direct Fire"
            ],
            "Gír": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "martu",
          "name": "Martu",
          "type": "Light Warrior",
          "desc": "Amorite raiders",
          "move": 7,
          "training": 5,
          "points": 17,
          "comps": [
            [
              3,
              4
            ],
            [
              2,
              6
            ]
          ],
          "equip": [
            "Ilar",
            "Pāšum"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Ilar throwsticks",
                  "w": [
                    "Ilar",
                    "Pāšum"
                  ],
                  "c": 0
                },
                {
                  "name": "Ĝešbu javelins",
                  "w": [
                    "Ĝešbu",
                    "Pāšum"
                  ],
                  "c": 1
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  11
                ],
                [
                  "Lead Captain",
                  7
                ]
              ]
            }
          ],
          "rules": [
            "Mercenary",
            "Ambush"
          ],
          "weapons": {
            "Ilar": [
              "6”",
              "5",
              "4",
              "Throwing Weapon"
            ],
            "Pāšum": [
              "3",
              "3",
              "5",
              "Cleaving Blade (4)"
            ],
            "Ĝešbu": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ]
          }
        },
        {
          "id": "lu-gesbu",
          "name": "Lú-ĝešbu",
          "type": "Skirmishing Warrior",
          "desc": "javelin skirmishers",
          "move": 7,
          "training": 5,
          "points": 17,
          "range": [
            8,
            12
          ],
          "equip": [
            "Ĝešbu"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Scout"
          ],
          "weapons": {
            "Ĝešbu": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ]
          }
        },
        {
          "id": "lu-dalus",
          "name": "Lú-daluš",
          "type": "Skirmishing Warrior",
          "desc": "slingers",
          "move": 7,
          "training": 5,
          "points": 25,
          "range": [
            8,
            12
          ],
          "equip": [
            "Daluš"
          ],
          "gear": [
            "Gír"
          ],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Ranger Captain",
                  8
                ],
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Daluš": [
              "28”",
              "5",
              "4",
              "Wide Attack"
            ],
            "Gír": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "gigir",
          "name": "Gigir",
          "type": "Chariot",
          "desc": "four-wheeled battle wagons",
          "move": 8,
          "training": 5,
          "points": 73,
          "comps": [
            [
              1,
              3
            ],
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 1,
            "horses": 4
          },
          "equip": [
            "Ĝešbu",
            "Ĝiš-gíd-da",
            "Kunga"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lord",
                  20
                ]
              ]
            }
          ],
          "rules": [
            "Unwieldy (1)"
          ],
          "weapons": {
            "Ĝešbu": [
              "5 / 8”",
              "5",
              "6",
              "1 Attack Melee, 2 Attacks Shooting. Throwing Weapon"
            ],
            "Ĝiš-gíd-da": [
              "8",
              "5",
              "6",
              "1 Attack"
            ],
            "Kunga": [
              "2",
              "5",
              "4",
              "4 Attacks, can only use on Charge. May be used in conjunction with Ĝešbu or Ĝiš-gíd-da"
            ]
          }
        },
        {
          "id": "gigir-tur",
          "name": "Gigir-tur",
          "type": "Chariot",
          "desc": "light two-wheeled straddle cars",
          "move": 11,
          "training": 4,
          "points": 41,
          "comps": [
            [
              1,
              3
            ],
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 0,
            "horses": 4,
            "horseUS": 1
          },
          "equip": [
            "Ĝešbu",
            "Kunga"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [],
          "rules": [
            "Feign Retreat"
          ],
          "weapons": {
            "Ĝešbu": [
              "5 / 8”",
              "4",
              "6",
              "1 Attack. Throwing Weapon"
            ],
            "Kunga": [
              "2",
              "5",
              "4",
              "4 Attacks, can only use on Charge. May be used in conjunction with Ĝešbu"
            ]
          },
          "custom": {
            "Straddle Car": "Each Kunga counts as 1 Unit Strength instead of 2, so each car is Unit Strength 5."
          }
        }
      ]
    },
    {
      "id": "egypt",
      "name": "Dynastic Egypt",
      "units": [
        {
          "id": "mnfyt",
          "name": "Mnfꜣt",
          "type": "Warrior",
          "desc": "veteran spearmen",
          "move": 6,
          "training": 5,
          "points": 12,
          "comps": [
            [
              4,
              5
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Nỉwy"
          ],
          "gear": [
            "Bꜣgsw"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Nỉwy spear",
                  "w": [
                    "Nỉwy"
                  ],
                  "c": 0
                },
                {
                  "name": "Ḫpš khopesh",
                  "w": [
                    "Ḫpš"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  7
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Nỉwy": [
              "8",
              "5",
              "5",
              "Reach (1)"
            ],
            "Ḫpš": [
              "3",
              "5",
              "5",
              "Sunder (1) against units with a Shield"
            ],
            "Bꜣgsw": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "nhtw-a",
          "name": "Nḫtw-ꜥ",
          "type": "Warrior",
          "desc": "elite close-combat infantry",
          "move": 6,
          "training": 6,
          "points": 15,
          "comps": [
            [
              3,
              5
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Ḫpš"
          ],
          "gear": [],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Ḫpš khopesh",
                  "w": [
                    "Ḫpš"
                  ],
                  "c": 0,
                  "shield": "Shield"
                },
                {
                  "name": "Mỉnb axe",
                  "w": [
                    "Mỉnb"
                  ],
                  "c": 0,
                  "shield": "Shield"
                },
                {
                  "name": "Ỉqḥw mace-axe",
                  "also": "Shield",
                  "w": [
                    "Ỉqḥw"
                  ],
                  "c": 1,
                  "shield": null
                }
              ]
            },
            {
              "label": "Light Armor",
              "kind": "add",
              "body": "Light Armor",
              "c": 3
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  13
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Ḫpš": [
              "3",
              "6",
              "5",
              "Sunder (1) against units with a Shield"
            ],
            "Mỉnb": [
              "3",
              "4",
              "5",
              "Cleaving Blade (4)"
            ],
            "Ỉqḥw": [
              "5",
              "4",
              "6",
              "Sunder (2)"
            ]
          }
        },
        {
          "id": "smsw-n-hmf-retinue",
          "name": "Šmsw n Ḥm.f Retinue",
          "type": "Warrior",
          "desc": "Pharaoh's foot guard",
          "move": 5,
          "training": 8,
          "points": 17,
          "comps": [
            [
              1,
              5
            ]
          ],
          "equip": [
            "Ḫpš"
          ],
          "gear": [],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Ḫpš khopesh",
                  "w": [
                    "Ḫpš"
                  ],
                  "c": 0,
                  "shield": "Shield"
                },
                {
                  "name": "Ỉqḥw mace-axe",
                  "also": "Shield",
                  "w": [
                    "Ỉqḥw"
                  ],
                  "c": 1,
                  "shield": null
                }
              ]
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lord",
                  27
                ],
                [
                  "Commander",
                  56
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Army Standard Bearer",
                  40
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Inspiring": "During the Combat Phase, this unit may remove its Hold Action Token to give one friendly unit within 12” +1 Accuracy with melee attacks until the end of the phase."
          },
          "weapons": {
            "Ḫpš": [
              "3",
              "6",
              "5",
              "Sunder (1) against units with a Shield"
            ],
            "Ỉqḥw": [
              "5",
              "4",
              "6",
              "Sunder (2)"
            ]
          }
        },
        {
          "id": "styw",
          "name": "Styw",
          "type": "Warrior",
          "desc": "formed archers",
          "move": 6,
          "training": 5,
          "points": 15,
          "comps": [
            [
              4,
              4
            ],
            [
              3,
              4
            ]
          ],
          "equip": [
            "Pḏt"
          ],
          "gear": [
            "Bꜣgsw"
          ],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Bow",
              "kind": "swap",
              "choices": [
                {
                  "name": "Pḏt self bow",
                  "w": [
                    "Pḏt"
                  ],
                  "c": 0
                },
                {
                  "name": "ꜥb composite bow",
                  "w": [
                    "ꜥb"
                  ],
                  "c": 1
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  5
                ]
              ]
            },
            {
              "one": [
                [
                  "Volleymaster",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Pḏt": [
              "24”",
              "5",
              "4",
              "Direct Fire, Unwieldy (1)"
            ],
            "ꜥb": [
              "24”",
              "5",
              "4",
              "Recurve Bow, Direct Fire"
            ],
            "Bꜣgsw": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "nfrw",
          "name": "Nfrw",
          "type": "Warrior",
          "desc": "young recruits",
          "move": 6,
          "training": 4,
          "points": 8,
          "comps": [
            [
              4,
              6
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Nỉwy"
          ],
          "gear": [
            "Bꜣgsw"
          ],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Nỉwy spear",
                  "w": [
                    "Nỉwy"
                  ],
                  "c": 0
                },
                {
                  "name": "Mỉnb axe",
                  "w": [
                    "Mỉnb"
                  ],
                  "c": 0
                },
                {
                  "name": "Nsỉwt javelins",
                  "w": [
                    "Nsỉwt"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Shields",
              "kind": "add",
              "shield": "Shield",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Taskmaster",
                  5
                ]
              ]
            },
            {
              "one": [
                [
                  "Lead Captain",
                  4
                ]
              ]
            }
          ],
          "rules": [
            "Levy"
          ],
          "weapons": {
            "Nỉwy": [
              "8",
              "4",
              "5",
              "Reach (1)"
            ],
            "Mỉnb": [
              "3",
              "3",
              "5",
              "Cleaving Blade (4)"
            ],
            "Nsỉwt": [
              "6 / 8”",
              "4",
              "6",
              "Throwing Weapon"
            ],
            "Bꜣgsw": [
              "1",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "srdn",
          "name": "Šrdn",
          "type": "Warrior",
          "desc": "Sea People guardsmen",
          "move": 6,
          "training": 6,
          "points": 16,
          "comps": [
            [
              3,
              5
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Ḥrp"
          ],
          "gear": [],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  11
                ],
                [
                  "Lead Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [
            "Guard",
            "Mercenary"
          ],
          "weapons": {
            "Ḥrp": [
              "4",
              "6",
              "6",
              "Thrusting Blade"
            ]
          }
        },
        {
          "id": "narn",
          "name": "Nꜥrn",
          "type": "Warrior",
          "desc": "Canaanite elite troops",
          "move": 6,
          "training": 6,
          "points": 15,
          "comps": [
            [
              3,
              5
            ],
            [
              2,
              6
            ]
          ],
          "equip": [
            "Nỉwy"
          ],
          "gear": [
            "Ḫpš"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [
            "Ambush",
            "Mercenary"
          ],
          "weapons": {
            "Nỉwy": [
              "8",
              "6",
              "5",
              "Reach (1)"
            ],
            "Ḫpš": [
              "3",
              "6",
              "5",
              "Sunder (1) against units with a Shield"
            ]
          }
        },
        {
          "id": "phrrw",
          "name": "Pḥrrw",
          "type": "Skirmishing Warrior",
          "desc": "chariot support",
          "move": 8,
          "training": 5,
          "points": 19,
          "range": [
            6,
            12
          ],
          "equip": [
            "Nsỉwt"
          ],
          "gear": [
            "Bꜣgsw"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Surefooted (Sand)"
          ],
          "custom": {
            "Chariot Runners": "+1 Accuracy in Melee against enemy units that are also Locked in Combat with a friendly Chariot unit."
          },
          "weapons": {
            "Nsỉwt": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Bꜣgsw": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "snnw",
          "name": "Snnyw",
          "type": "Chariot",
          "desc": "chariot archers",
          "move": 11,
          "training": 6,
          "points": 68,
          "comps": [
            [
              1,
              4
            ],
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 1,
            "horses": 2
          },
          "equip": [
            "ꜥb",
            "Horses"
          ],
          "gear": [
            "Bꜣgsw"
          ],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Crew weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "ꜥb composite bow",
                  "w": [
                    "ꜥb",
                    "Horses"
                  ],
                  "c": 0
                },
                {
                  "name": "Nsỉwt javelins",
                  "w": [
                    "Nsỉwt",
                    "Horses"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Light Armor (crew)",
              "kind": "add",
              "body": "Light Armor",
              "c": 7
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Standard Bearer",
                  20
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  16
                ]
              ]
            }
          ],
          "rules": [
            "Feign Charge"
          ],
          "weapons": {
            "ꜥb": [
              "20”",
              "6",
              "4",
              "2 Attacks. Recurve Bow, Direct Fire"
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "2 Attacks, can only use on Charge. May be used in conjunction with Nsỉwt"
            ],
            "Nsỉwt": [
              "6 / 8”",
              "5",
              "6",
              "1 Attack Melee, 2 Attacks Shooting. Throwing Weapon"
            ],
            "Bꜣgsw": [
              "1",
              "5",
              "5",
              "1 Attack, cannot be used on Charge"
            ]
          },
          "custom": {
            "Shooting Platform": "Shooting attacks against targets within half of the weapon's printed range ignore the On the Move penalty."
          }
        },
        {
          "id": "pr-aa-retinue",
          "name": "Pr-ꜥꜣ Retinue",
          "type": "Chariot",
          "desc": "Pharaoh’s own chariots",
          "move": 10,
          "training": 8,
          "points": 76,
          "comps": [
            [
              1,
              3
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 1,
            "horses": 2
          },
          "equip": [
            "ꜥb",
            "Horses"
          ],
          "gear": [
            "Ḫpš"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lord",
                  20
                ],
                [
                  "Commander",
                  43
                ],
                [
                  "Army Standard Bearer",
                  27
                ],
                [
                  "Army Musician",
                  60
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Shooting Platform": "Shooting attacks against targets within half of the weapon's printed range ignore the On the Move penalty.",
            "Inspiring": "During the Combat Phase, this unit may remove its Hold Action Token to give one friendly unit within 12” +1 Accuracy with melee attacks until the end of the phase."
          },
          "weapons": {
            "ꜥb": [
              "20”",
              "7",
              "4",
              "2 Attacks. Recurve Bow, Direct Fire"
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "2 Attacks, can only use on Charge"
            ],
            "Ḫpš": [
              "2",
              "6",
              "5",
              "1 Attack, cannot be used on Charge. Sunder (1) against units with a Shield"
            ]
          }
        }
      ]
    },
    {
      "id": "hittite",
      "name": "Hittite Empire",
      "units": [
        {
          "id": "levy-infantry",
          "name": "Nam.Ra",
          "type": "Warrior",
          "desc": "resettled captive levy",
          "move": 6,
          "training": 4,
          "points": 9,
          "comps": [
            [
              4,
              6
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Šukur"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Šukur spear",
                  "w": [
                    "Šukur"
                  ],
                  "c": 0
                },
                {
                  "name": "Ḫa.Zi.In axe",
                  "w": [
                    "Ḫa.Zi.In"
                  ],
                  "c": 0
                },
                {
                  "name": "Giš.Tukul club",
                  "w": [
                    "Giš.Tukul"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Shields",
              "kind": "add",
              "shield": "Shield",
              "c": 1,
              "unlessWeapon": "Šukur"
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Taskmaster",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Lead Captain",
                  4
                ]
              ]
            }
          ],
          "rules": [
            "Levy"
          ],
          "weapons": {
            "Šukur": [
              "9",
              "4",
              "6",
              "Reach (1)"
            ],
            "Ḫa.Zi.In": [
              "3",
              "3",
              "5",
              "Cleaving Blade (4)"
            ],
            "Giš.Tukul": [
              "3",
              "3",
              "4",
              "Sunder (2)"
            ]
          }
        },
        {
          "id": "hattian-infantry",
          "name": "Karaš Ḫatti",
          "type": "Warrior",
          "desc": "Hittite line infantry",
          "move": 6,
          "training": 5,
          "points": 12,
          "comps": [
            [
              4,
              5
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Šukur"
          ],
          "gear": [
            "Gír"
          ],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Šukur spear",
                  "w": [
                    "Šukur"
                  ],
                  "c": 0
                },
                {
                  "name": "Gír.Gal sword",
                  "w": [
                    "Gír.Gal"
                  ],
                  "c": 0
                },
                {
                  "name": "Gír.Gal.Gur sword",
                  "w": [
                    "Gír.Gal.Gur"
                  ],
                  "c": 0
                },
                {
                  "name": "Ḫa.Zi.In axe",
                  "w": [
                    "Ḫa.Zi.In"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Shield",
              "kind": "add",
              "shield": "Shield",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Standard Bearer",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Šukur": [
              "9",
              "5",
              "6",
              "Reach (1). With Shield equipped: -1 Accuracy and Unwieldy (1)"
            ],
            "Gír.Gal": [
              "3",
              "5",
              "6",
              "Parrying Blade"
            ],
            "Gír.Gal.Gur": [
              "3",
              "4",
              "5",
              "Cleaving Blade (3)"
            ],
            "Ḫa.Zi.In": [
              "3",
              "3",
              "5",
              "Cleaving Blade (4)"
            ],
            "Gír": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "hattian-royal-guard",
          "name": "Mešedi",
          "type": "Warrior",
          "desc": "royal bodyguard",
          "move": 6,
          "training": 6,
          "points": 21,
          "comps": [
            [
              2,
              5
            ],
            [
              2,
              6
            ]
          ],
          "equip": [
            "Šukur"
          ],
          "gear": [
            "Gír"
          ],
          "body": "Túg.ŠirʾAm",
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Šukur spear",
                  "w": [
                    "Šukur"
                  ],
                  "c": 0
                },
                {
                  "name": "Gír.Gal sword",
                  "w": [
                    "Gír.Gal"
                  ],
                  "c": 0
                },
                {
                  "name": "Gír.Gal.Gur sword",
                  "w": [
                    "Gír.Gal.Gur"
                  ],
                  "c": 0
                },
                {
                  "name": "Ḫa.Zi.In axe",
                  "w": [
                    "Ḫa.Zi.In"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Shield",
              "kind": "add",
              "shield": "Shield",
              "c": 3
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lead Captain",
                  8
                ],
                [
                  "Standard Bearer",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Lord",
                  20
                ]
              ]
            }
          ],
          "rules": [
            "Guard",
            "Noble"
          ],
          "armors": {
            "Túg.ŠirʾAm": {
              "v": 1,
              "shoot": 1,
              "text": "+1 Armor against Shooting attacks",
              "move": -1
            }
          },
          "weapons": {
            "Šukur": [
              "9",
              "6",
              "6",
              "Reach (1). With Shield equipped: -1 Accuracy and Unwieldy (1)"
            ],
            "Gír.Gal": [
              "3",
              "6",
              "6",
              "Parrying Blade"
            ],
            "Gír.Gal.Gur": [
              "3",
              "4",
              "5",
              "Cleaving Blade (3)"
            ],
            "Ḫa.Zi.In": [
              "3",
              "3",
              "5",
              "Cleaving Blade (4)"
            ],
            "Gír": [
              "1",
              "7",
              "5",
              ""
            ]
          }
        },
        {
          "id": "royal-retinue",
          "name": "Mešedi Retinue",
          "type": "Warrior",
          "desc": "the king’s own bodyguard",
          "move": 5,
          "training": 7,
          "points": 18,
          "comps": [
            [
              1,
              5
            ]
          ],
          "equip": [
            "Šukur"
          ],
          "gear": [
            "Gír"
          ],
          "body": "Túg.ŠirʾAm",
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Šukur spear",
                  "w": [
                    "Šukur"
                  ],
                  "c": 0
                },
                {
                  "name": "Gír.Gal sword",
                  "w": [
                    "Gír.Gal"
                  ],
                  "c": 0
                },
                {
                  "name": "Gír.Gal.Gur sword",
                  "w": [
                    "Gír.Gal.Gur"
                  ],
                  "c": 0
                },
                {
                  "name": "Ḫa.Zi.In axe",
                  "w": [
                    "Ḫa.Zi.In"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Shield",
              "kind": "add",
              "shield": "Shield",
              "c": 4
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lord",
                  23
                ],
                [
                  "Commander",
                  56
                ],
                [
                  "Army Musician",
                  80
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  19
                ]
              ]
            }
          ],
          "rules": [
            "Noble"
          ],
          "armors": {
            "Túg.ŠirʾAm": {
              "v": 1,
              "shoot": 1,
              "text": "+1 Armor against Shooting attacks",
              "move": -1
            }
          },
          "weapons": {
            "Šukur": [
              "9",
              "6",
              "6",
              "Reach (1). With Shield equipped: -1 Accuracy and Unwieldy (1)"
            ],
            "Gír.Gal": [
              "3",
              "6",
              "6",
              "Parrying Blade"
            ],
            "Gír.Gal.Gur": [
              "3",
              "4",
              "5",
              "Cleaving Blade (3)"
            ],
            "Ḫa.Zi.In": [
              "3",
              "3",
              "5",
              "Cleaving Blade (4)"
            ],
            "Gír": [
              "1",
              "7",
              "5",
              ""
            ]
          }
        },
        {
          "id": "hattian-archers",
          "name": "Giš.Ban Ḫatti",
          "type": "Light Warrior",
          "desc": "Hittite archers",
          "move": 7,
          "training": 5,
          "points": 20,
          "comps": [
            [
              4,
              4
            ],
            [
              2,
              6
            ]
          ],
          "equip": [
            "Giš.Ban"
          ],
          "gear": [
            "Gír"
          ],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Volleymaster",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Giš.Ban": [
              "24”",
              "5",
              "4",
              "Direct Fire"
            ],
            "Gír": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "allied-archers",
          "name": "Giš.Ban Arzawa",
          "type": "Light Warrior",
          "desc": "archers from Arzawa",
          "move": 7,
          "training": 4,
          "points": 17,
          "comps": [
            [
              4,
              4
            ],
            [
              2,
              6
            ]
          ],
          "equip": [
            "Giš.Ban"
          ],
          "gear": [
            "Gír"
          ],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  5
                ]
              ]
            },
            {
              "one": [
                [
                  "Bowmaster",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Mercenary"
          ],
          "weapons": {
            "Giš.Ban": [
              "24”",
              "6",
              "4",
              "Recurve Bow, Direct Fire"
            ],
            "Gír": [
              "1",
              "6",
              "4",
              ""
            ]
          }
        },
        {
          "id": "hattian-peltasts",
          "name": "Šukur.Tur Ḫatti",
          "type": "Skirmishing Warrior",
          "desc": "Hittite javelin skirmishers",
          "move": 7,
          "training": 5,
          "points": 24,
          "range": [
            8,
            12
          ],
          "equip": [
            "Šukur.Tur"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Šukur.Tur javelins",
                  "w": [
                    "Šukur.Tur"
                  ],
                  "c": 0
                },
                {
                  "name": "Ḫa.Zi.In axe",
                  "w": [
                    "Ḫa.Zi.In"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Buckler",
              "kind": "add",
              "shield": "Buckler",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Skirmish Captain",
                  11
                ],
                [
                  "Ranger Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [
            "Ambush"
          ],
          "weapons": {
            "Šukur.Tur": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Ḫa.Zi.In": [
              "3",
              "3",
              "5",
              "Cleaving Blade (4)"
            ]
          }
        },
        {
          "id": "allied-peltasts",
          "name": "Šukur.Tur Kaška",
          "type": "Skirmishing Warrior",
          "desc": "Kaška hill tribesmen",
          "move": 7,
          "training": 4,
          "points": 22,
          "range": [
            6,
            10
          ],
          "equip": [
            "Šukur.Tur"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Šukur.Tur javelins",
                  "w": [
                    "Šukur.Tur"
                  ],
                  "c": 0
                },
                {
                  "name": "Kuš.Daluš sling and Gír dagger",
                  "w": [
                    "Kuš.Daluš",
                    "Gír"
                  ],
                  "c": 5
                }
              ]
            },
            {
              "label": "Buckler",
              "kind": "add",
              "shield": "Buckler",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Ranger Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [
            "Ambush",
            "Surefooted (Woodland)",
            "Mercenary"
          ],
          "weapons": {
            "Šukur.Tur": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Kuš.Daluš": [
              "24”",
              "5",
              "4",
              "Wide Attack. No movement penalty"
            ],
            "Gír": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "hattian-chariots",
          "name": "Anše.Kur.Ra Ḫatti",
          "type": "Chariot",
          "desc": "three-man Hittite chariots with a shield-bearer",
          "move": 10,
          "training": 6,
          "points": 78,
          "comps": [
            [
              1,
              4
            ],
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 2,
            "horses": 2
          },
          "equip": [
            "Šukur",
            "Horses"
          ],
          "gear": [],
          "body": null,
          "shield": "Shield",
          "shieldBearer": 1,
          "equipShort": "spear",
          "opts": [
            {
              "label": "Crew weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Šukur spear",
                  "w": [
                    "Šukur",
                    "Horses"
                  ],
                  "c": 0
                },
                {
                  "name": "Šukur.Tur javelins",
                  "w": [
                    "Šukur.Tur",
                    "Horses"
                  ],
                  "c": 4
                },
                {
                  "name": "Giš.Ban bow",
                  "w": [
                    "Giš.Ban",
                    "Horses"
                  ],
                  "c": 7
                }
              ]
            },
            {
              "label": "Túg.ŠirʾAm armor (crew)",
              "kind": "add",
              "body": "Túg.ŠirʾAm",
              "c": 8
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lord",
                  20
                ]
              ]
            }
          ],
          "rules": [
            "Feign Charge",
            "Shield Bearer"
          ],
          "custom": {
            "Runners": "At the end of the Activation Phase, before Combat, if this unit does not have a Run, Charge, or Flee token and is not locked in combat, it gets bonus attacks. Before the Army Musician’s choice, you may select an enemy unit within 6” to target with bonus attacks equal to the number of Chariot models in this unit, at Accuracy 5 and Strength 5. These attacks cannot be modified."
          },
          "armors": {
            "Túg.ŠirʾAm": {
              "v": 1,
              "shoot": 1,
              "text": "+1 Armor against Shooting attacks"
            }
          },
          "weapons": {
            "Šukur": [
              "8",
              "5",
              "6",
              "1 Attack"
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "2 Attacks, can only use on Charge. May be used in conjunction with Šukur.Tur or Šukur"
            ],
            "Šukur.Tur": [
              "5 / 8”",
              "5",
              "6",
              "1 Attack Melee, 2 Attacks Shooting. Throwing Weapon"
            ],
            "Giš.Ban": [
              "24”",
              "5",
              "4",
              "2 Attacks. Direct Fire"
            ]
          }
        },
        {
          "id": "allied-chariots",
          "name": "Anše.Kur.Ra Mittanni",
          "type": "Chariot",
          "desc": "Mitanni chariot archers",
          "move": 11,
          "training": 5,
          "points": 77,
          "comps": [
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 1,
            "horses": 2
          },
          "equip": [
            "Giš.Ban",
            "Horses"
          ],
          "gear": [
            "Gír"
          ],
          "body": "Túg.ŠirʾAm",
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Mercenary"
          ],
          "armors": {
            "Túg.ŠirʾAm": {
              "v": 1,
              "shoot": 1,
              "text": "+1 Armor against Shooting attacks"
            }
          },
          "weapons": {
            "Giš.Ban": [
              "24”",
              "6",
              "4",
              "2 Attacks. Recurve Bow, Direct Fire"
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "2 Attacks, can only use on Charge"
            ],
            "Gír": [
              "1",
              "5",
              "5",
              "1 Attack, cannot be used on Charge"
            ]
          },
          "custom": {
            "Kikkuli's Horses": "This unit ignores Wheeled Vehicle and turns like a Cavalry unit. Commander and Musician Special Moves still only move it directly forward or backwards."
          }
        }
      ]
    },
    {
      "id": "assyria",
      "name": "Neo-Assyrian Empire",
      "units": [
        {
          "id": "assyrian-spearmen",
          "name": "Qurādū",
          "type": "Warrior",
          "desc": "standing-army spearmen",
          "move": 6,
          "training": 6,
          "points": 15,
          "comps": [
            [
              4,
              4
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Asmarû"
          ],
          "gear": [
            "Namṣaru"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [
            {
              "label": "Sidearm",
              "kind": "swap",
              "choices": [
                {
                  "name": "Namṣaru sword",
                  "gear": [
                    "Namṣaru"
                  ],
                  "c": 0
                },
                {
                  "name": "Kakku mace",
                  "gear": [
                    "Kakku"
                  ],
                  "c": 1
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Rear Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Asmarû": [
              "8",
              "5",
              "6",
              "Reach (1)"
            ],
            "Kakku": [
              "3",
              "4",
              "4",
              "Sunder (2)"
            ],
            "Namṣaru": [
              "3",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "assyrian-pavise-teams",
          "name": "Ṣāb Qašti",
          "type": "Warrior",
          "desc": "archers behind tall shields",
          "move": 6,
          "training": 6,
          "points": 20,
          "comps": [
            [
              3,
              5
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Asmarû",
            "Qaštu"
          ],
          "gear": [
            "Patru"
          ],
          "body": "Light Armor",
          "shield": null,
          "mixed": {
            "front": {
              "label": "1st Rank",
              "w": [
                "Asmarû"
              ],
              "shield": "Kabābu"
            },
            "rest": {
              "label": "Archer ranks",
              "w": [
                "Qaštu"
              ],
              "shield": null
            }
          },
          "opts": [
            {
              "label": "Sariam scale coat (replaces Light Armor)",
              "kind": "add",
              "body": "Sariam",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Rear Captain",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Volleymaster",
                  11
                ],
                [
                  "Bowmaster",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Mixed Unit",
            "Unwieldy (1)"
          ],
          "armors": {
            "Kabābu": {
              "v": 2,
              "move": -1,
              "runflee": -1,
              "text": "Unwieldy (1). -1 Armor while the unit has a Run or Flee Action Token",
              "grants": [
                "Pavise"
              ]
            },
            "Sariam": {
              "v": 1,
              "shoot": 1,
              "move": -1,
              "text": "+1 Armor against Shooting attacks"
            }
          },
          "weapons": {
            "Asmarû": [
              "8",
              "5",
              "6",
              "Reach (1)"
            ],
            "Qaštu": [
              "24”",
              "5",
              "4",
              "Recurve Bow, Direct Fire"
            ],
            "Patru": [
              "1",
              "6",
              "5",
              ""
            ]
          },
          "frontArcArmor": true
        },
        {
          "id": "assyrian-royal-spearmen",
          "name": "Kiṣir Šarrūti",
          "type": "Warrior",
          "desc": "the king's standing guard regiment",
          "move": 6,
          "training": 7,
          "points": 20,
          "comps": [
            [
              3,
              5
            ],
            [
              2,
              4
            ]
          ],
          "equip": [
            "Asmarû"
          ],
          "gear": [
            "Namṣaru"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [
            {
              "label": "Sidearm",
              "kind": "swap",
              "choices": [
                {
                  "name": "Namṣaru sword",
                  "gear": [
                    "Namṣaru"
                  ],
                  "c": 0
                },
                {
                  "name": "Kakku mace",
                  "gear": [
                    "Kakku"
                  ],
                  "c": 1
                }
              ]
            },
            {
              "label": "Sariam scale coat (replaces Light Armor)",
              "kind": "add",
              "body": "Sariam",
              "c": 1
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Lord",
                  23
                ],
                [
                  "Rear Captain",
                  9
                ]
              ]
            }
          ],
          "rules": [
            "Guard"
          ],
          "armors": {
            "Sariam": {
              "v": 1,
              "shoot": 1,
              "move": -1,
              "text": "+1 Armor against Shooting attacks"
            }
          },
          "weapons": {
            "Asmarû": [
              "8",
              "6",
              "6",
              "Reach (1), Melee Suppression"
            ],
            "Kakku": [
              "3",
              "5",
              "4",
              "Sunder (2), Melee Suppression"
            ],
            "Namṣaru": [
              "3",
              "6",
              "5",
              "Melee Suppression"
            ]
          }
        },
        {
          "id": "assyrian-royal-retinue",
          "name": "Ša Šēpē Retinue",
          "type": "Warrior",
          "desc": "the king's own bodyguard",
          "move": 5,
          "training": 8,
          "points": 20,
          "comps": [
            [
              1,
              4
            ]
          ],
          "equip": [
            "Asmarû"
          ],
          "gear": [
            "Namṣaru"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [
            {
              "label": "Sidearm",
              "kind": "swap",
              "choices": [
                {
                  "name": "Namṣaru sword",
                  "gear": [
                    "Namṣaru"
                  ],
                  "c": 0
                },
                {
                  "name": "Kakku mace",
                  "gear": [
                    "Kakku"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Sariam scale coat (replaces Light Armor)",
              "kind": "add",
              "body": "Sariam",
              "c": 1
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ]
            },
            {
              "req": true,
              "one": [
                [
                  "Commander",
                  56
                ],
                [
                  "Lord",
                  27
                ]
              ]
            }
          ],
          "rules": [
            "Disciplined"
          ],
          "armors": {
            "Sariam": {
              "v": 1,
              "shoot": 1,
              "move": -1,
              "text": "+1 Armor against Shooting attacks"
            }
          },
          "weapons": {
            "Asmarû": [
              "8",
              "6",
              "6",
              "Reach (1), Melee Suppression"
            ],
            "Kakku": [
              "3",
              "5",
              "4",
              "Sunder (2), Melee Suppression"
            ],
            "Namṣaru": [
              "3",
              "6",
              "5",
              "Melee Suppression"
            ]
          }
        },
        {
          "id": "assyrian-levy",
          "name": "Ṣāb Šarri",
          "type": "Warrior",
          "desc": "provincial muster",
          "move": 6,
          "training": 4,
          "points": 9,
          "comps": [
            [
              4,
              6
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Asmarû"
          ],
          "gear": [
            "Patru"
          ],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Asmarû spear",
                  "w": [
                    "Asmarû"
                  ],
                  "c": 0
                },
                {
                  "name": "Ḫuṭāru club",
                  "w": [
                    "Ḫuṭāru"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Shield",
              "kind": "add",
              "shield": "Shield",
              "c": 1
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lead Captain",
                  4
                ],
                [
                  "Taskmaster",
                  5
                ]
              ]
            }
          ],
          "rules": [
            "Levy"
          ],
          "weapons": {
            "Asmarû": [
              "8",
              "4",
              "6",
              "Reach (1)"
            ],
            "Ḫuṭāru": [
              "3",
              "4",
              "4",
              "Sunder (1)"
            ],
            "Patru": [
              "1",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "assyrian-auxiliary-archers",
          "name": "Itu'ayū",
          "type": "Light Warrior",
          "desc": "Aramean tribal bowmen",
          "move": 7,
          "training": 5,
          "points": 17,
          "comps": [
            [
              4,
              4
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Qaštu Itu'ayītu"
          ],
          "gear": [
            "Patru"
          ],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Volleymaster",
                  11
                ],
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Tribal Leader",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Ranger Captain",
                  7
                ]
              ]
            }
          ],
          "rules": [
            "Levy"
          ],
          "weapons": {
            "Qaštu Itu'ayītu": [
              "24”",
              "5",
              "4",
              "Direct Fire"
            ],
            "Patru": [
              "1",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "assyrian-gurreans",
          "name": "Gurrāyū",
          "type": "Light Warrior",
          "desc": "crested-helmet auxiliary spearmen",
          "move": 7,
          "training": 5,
          "points": 15,
          "comps": [
            [
              4,
              4
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Asmarû"
          ],
          "gear": [
            "Patru"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Enforcers": "Friendly Ṣāb Šarri and Itu'ayū units within 6” of this unit gain +1 to Break Tests."
          },
          "weapons": {
            "Asmarû": [
              "8",
              "5",
              "6",
              "Reach (1)"
            ],
            "Patru": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "assyrian-slingers",
          "name": "Kallāpū",
          "type": "Light Warrior",
          "desc": "armored slingers",
          "move": 7,
          "training": 5,
          "points": 16,
          "comps": [
            [
              3,
              4
            ],
            [
              2,
              4
            ]
          ],
          "equip": [
            "Aspu"
          ],
          "gear": [
            "Patru"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Skirmish Captain",
                  11
                ],
                [
                  "Lead Captain",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Ranger Captain",
                  7
                ]
              ]
            }
          ],
          "rules": [
            "Volley"
          ],
          "weapons": {
            "Aspu": [
              "28”",
              "5",
              "4",
              "Wide Attack"
            ],
            "Patru": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "assyrian-paired-cavalry",
          "name": "Ša Pētḫalli",
          "type": "Cavalry",
          "desc": "horse archers riding in pairs",
          "move": 10,
          "training": 6,
          "points": 23,
          "comps": [
            [
              1,
              6
            ],
            [
              2,
              4
            ]
          ],
          "equip": [
            "Qaštu"
          ],
          "gear": [
            "Namṣaru"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Pairs",
              "kind": "swap",
              "choices": [
                {
                  "name": "Archer and shield-bearer pairs",
                  "w": [
                    "Qaštu"
                  ],
                  "c": 0
                },
                {
                  "name": "Archers and lancers",
                  "w": [
                    "Qaštu",
                    "Ariktu"
                  ],
                  "shield": null,
                  "c": 3
                },
                {
                  "name": "Archers and lancers with Light Armor and Barding",
                  "w": [
                    "Qaštu",
                    "Ariktu"
                  ],
                  "shield": null,
                  "body": "Light Armor",
                  "barding": "Barding",
                  "c": 7
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Bowmaster",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Mixed Unit",
            "Shield Bearer"
          ],
          "custom": {
            "Tappû": "The unit rides in pairs, side by side along each rank: an archer with the Qaštu and Namṣaru beside a partner. In the default pairs the partner is a shield-bearer who holds both horses' reins; shield-bearers carry a Shield and no weapons, and make no attacks. If the unit takes lancers, each partner instead carries the Ariktu and no Shield. The unit always has an even number of models, half archers and half partners."
          },
          "weapons": {
            "Qaštu": [
              "24”",
              "5",
              "4",
              "Recurve Bow, Direct Fire"
            ],
            "Ariktu": [
              "7",
              "5",
              "6",
              ""
            ],
            "Namṣaru": [
              "3",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "assyrian-chariots",
          "name": "Narkabāti",
          "type": "Chariot",
          "desc": "three-man chariots with an archer and a shield-bearer",
          "move": 10,
          "training": 6,
          "points": 83,
          "comps": [
            [
              1,
              4
            ],
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 2,
            "horses": 2
          },
          "equip": [
            "Qaštu",
            "Horses"
          ],
          "gear": [
            "Namṣaru"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "shieldBearer": 1,
          "opts": [
            {
              "label": "Crew weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Qaštu bow",
                  "w": [
                    "Qaštu",
                    "Horses"
                  ],
                  "c": 0
                },
                {
                  "name": "Ariktu lance",
                  "w": [
                    "Ariktu",
                    "Horses"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Sariam scale coat (crew, replaces Light Armor)",
              "kind": "add",
              "body": "Sariam",
              "c": 4
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Standard Bearer",
                  20
                ]
              ]
            }
          ],
          "rules": [
            "Shield Bearer"
          ],
          "armors": {
            "Sariam": {
              "v": 1,
              "shoot": 1,
              "text": "+1 Armor against Shooting attacks"
            }
          },
          "weapons": {
            "Qaštu": [
              "24”",
              "5",
              "4",
              "2 Attacks. Recurve Bow, Direct Fire"
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "2 Attacks, can only use on Charge. May be used in conjunction with the Ariktu"
            ],
            "Ariktu": [
              "7",
              "5",
              "6",
              "1 Attack"
            ],
            "Namṣaru": [
              "2",
              "5",
              "5",
              "1 Attack, cannot be used on Charge. May be used in conjunction with the Ariktu"
            ]
          }
        },
        {
          "id": "assyrian-royal-chariot",
          "name": "Mugerri Šarri Retinue",
          "type": "Chariot",
          "desc": "the king's four-horse chariot",
          "move": 10,
          "training": 8,
          "points": 133,
          "comps": [
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 3,
            "horses": 4
          },
          "equip": [
            "Qaštu",
            "Horses"
          ],
          "gear": [
            "Namṣaru"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "shieldBearer": 2,
          "equipShort": "bow",
          "opts": [
            {
              "label": "Crew weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Qaštu bow",
                  "w": [
                    "Qaštu",
                    "Horses"
                  ],
                  "c": 0
                },
                {
                  "name": "Ariktu lance",
                  "w": [
                    "Ariktu",
                    "Horses"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Sariam scale coat (crew, replaces Light Armor)",
              "kind": "add",
              "body": "Sariam",
              "c": 4
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Commander",
                  43
                ],
                [
                  "Army Standard Bearer",
                  27
                ]
              ]
            },
            {
              "one": [
                [
                  "Lord",
                  20
                ]
              ]
            }
          ],
          "rules": [
            "Shield Bearer",
            "Spearhead"
          ],
          "armors": {
            "Sariam": {
              "v": 1,
              "shoot": 1,
              "text": "+1 Armor against Shooting attacks"
            }
          },
          "weapons": {
            "Qaštu": [
              "24”",
              "5",
              "4",
              "2 Attacks. Recurve Bow, Direct Fire"
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "4 Attacks, can only use on Charge. May be used in conjunction with the Ariktu"
            ],
            "Ariktu": [
              "7",
              "6",
              "6",
              "1 Attack"
            ],
            "Namṣaru": [
              "2",
              "6",
              "5",
              "2 Attacks, cannot be used on Charge. May be used in conjunction with the Ariktu"
            ]
          }
        }
      ]
    },
    {
      "id": "kush",
      "name": "Kingdom of Kush",
      "units": [
        {
          "id": "msa",
          "name": "Mšꜥ",
          "type": "Warrior",
          "desc": "spearmen with bows",
          "move": 6,
          "training": 6,
          "points": 19,
          "comps": [
            [
              4,
              4
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Nỉwy",
            "Pḏt"
          ],
          "gear": [],
          "body": null,
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  8
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Nỉwy": [
              "8",
              "5",
              "5",
              "Reach (1)"
            ],
            "Pḏt": [
              "24”",
              "4",
              "4",
              "Direct Fire, Unwieldy (1)"
            ]
          }
        },
        {
          "id": "djamw",
          "name": "Ḏꜣmw",
          "type": "Warrior",
          "desc": "levy recruits",
          "move": 6,
          "training": 4,
          "points": 9,
          "comps": [
            [
              4,
              6
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Nỉwy"
          ],
          "gear": [
            "Bꜣgsw"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Taskmaster",
                  5
                ]
              ]
            },
            {
              "one": [
                [
                  "Lead Captain",
                  4
                ]
              ]
            }
          ],
          "rules": [
            "Levy"
          ],
          "weapons": {
            "Nỉwy": [
              "8",
              "4",
              "5",
              "Reach (1)"
            ],
            "Bꜣgsw": [
              "1",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "ahawtyw",
          "name": "ꜥḥꜣwtyw",
          "type": "Light Warrior",
          "desc": "mace warriors",
          "move": 7,
          "training": 6,
          "points": 12,
          "comps": [
            [
              3,
              4
            ],
            [
              2,
              6
            ]
          ],
          "equip": [
            "Ḥḏ"
          ],
          "gear": [],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "ꜥmꜥꜣt throwsticks",
              "kind": "add",
              "w": [
                "ꜥmꜥꜣt"
              ],
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  8
                ],
                [
                  "Musician",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  13
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Ḥḏ": [
              "3",
              "5",
              "5",
              "Sunder (1)"
            ],
            "ꜥmꜥꜣt": [
              "6”",
              "5",
              "4",
              "Throwing Weapon"
            ]
          }
        },
        {
          "id": "mswsw",
          "name": "Mšwš",
          "type": "Light Warrior",
          "desc": "Libyan swordsmen",
          "move": 7,
          "training": 5,
          "points": 16,
          "comps": [
            [
              3,
              4
            ],
            [
              2,
              6
            ]
          ],
          "equip": [
            "Nsỉwt",
            "Zft"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  11
                ],
                [
                  "Lead Captain",
                  7
                ]
              ]
            }
          ],
          "rules": [
            "Mercenary"
          ],
          "weapons": {
            "Nsỉwt": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Zft": [
              "5",
              "5",
              "5",
              "Thrusting Blade"
            ]
          }
        },
        {
          "id": "pdtyw",
          "name": "Pḏtyw",
          "type": "Skirmishing Warrior",
          "desc": "skirmishing archers",
          "move": 7,
          "training": 5,
          "points": 27,
          "range": [
            6,
            12
          ],
          "equip": [
            "Pḏt"
          ],
          "gear": [
            "Bꜣgsw"
          ],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Bowmaster",
                  13
                ],
                [
                  "Ranger Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Pḏt": [
              "28”",
              "6",
              "4",
              "Direct Fire, Unwieldy (1)"
            ],
            "Bꜣgsw": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "smsw",
          "name": "Šmsw Retinue",
          "type": "Light Warrior",
          "desc": "the king’s archer guard",
          "move": 6,
          "training": 7,
          "points": 24,
          "comps": [
            [
              1,
              5
            ]
          ],
          "equip": [
            "Pḏt"
          ],
          "gear": [
            "Bꜣgsw"
          ],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lead Captain",
                  9
                ],
                [
                  "Bowmaster",
                  13
                ]
              ]
            },
            {
              "req": true,
              "one": [
                [
                  "Lord",
                  23
                ],
                [
                  "Commander",
                  56
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Army Standard Bearer",
                  36
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Pḏt": [
              "28”",
              "7",
              "4",
              "Direct Fire, Unwieldy (1)"
            ],
            "Bꜣgsw": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "mdjayw",
          "name": "Mḏꜣyw",
          "type": "Skirmishing Warrior",
          "desc": "desert scouts",
          "move": 7,
          "training": 5,
          "points": 18,
          "range": [
            6,
            12
          ],
          "equip": [
            "ꜥmꜥꜣt"
          ],
          "gear": [
            "Bꜣgsw"
          ],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Houndmaster",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Ambush",
            "Surefooted (Stony Plain, Sand)"
          ],
          "weapons": {
            "ꜥmꜥꜣt": [
              "6”",
              "5",
              "4",
              "Throwing Weapon"
            ],
            "Bꜣgsw": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "ssmtyw",
          "name": "Ssmtyw",
          "type": "Light Cavalry",
          "desc": "javelin-armed horsemen",
          "move": 12,
          "training": 5,
          "points": 23,
          "comps": [
            [
              2,
              4
            ],
            [
              2,
              3
            ]
          ],
          "equip": [
            "Nsỉwt"
          ],
          "gear": [
            "Bꜣgsw"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Feign Charge",
            "Scout"
          ],
          "weapons": {
            "Nsỉwt": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Bꜣgsw": [
              "1",
              "6",
              "5",
              ""
            ]
          },
          "mountMorale": 2,
          "custom": {
            "Horses of Kush": "Each horse in this unit adds 2 to Starting Army Morale instead of 1."
          }
        },
        {
          "id": "wrrt",
          "name": "Wrrywt",
          "type": "Chariot",
          "desc": "chariot archers",
          "move": 11,
          "training": 6,
          "points": 77,
          "comps": [
            [
              1,
              4
            ],
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 1,
            "horses": 2
          },
          "equip": [
            "Pḏt",
            "Horses"
          ],
          "gear": [
            "Bꜣgsw"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Standard Bearer",
                  20
                ]
              ]
            }
          ],
          "rules": [
            "Aim",
            "Feign Charge"
          ],
          "weapons": {
            "Pḏt": [
              "24”",
              "6",
              "4",
              "2 Attacks. Direct Fire"
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "2 Attacks, can only use on Charge"
            ],
            "Bꜣgsw": [
              "1",
              "5",
              "5",
              "1 Attack, cannot be used on Charge"
            ]
          },
          "mountMorale": 2,
          "custom": {
            "Horses of Kush": "Each horse in this unit adds 2 to Starting Army Morale instead of 1."
          }
        }
      ]
    },
    {
      "id": "persia",
      "name": "Achaemenid Persia",
      "units": [
        {
          "id": "sparabara",
          "name": "Sparabārā",
          "type": "Warrior",
          "desc": "shieldbearers and archers",
          "move": 6,
          "training": 6,
          "points": 22,
          "comps": [
            [
              4,
              5
            ],
            [
              2,
              6
            ]
          ],
          "equip": [
            "Dargāršti",
            "Θanu"
          ],
          "gear": [
            "Akīnakah Kamna"
          ],
          "body": "Light Armor",
          "shield": null,
          "mixed": {
            "front": {
              "label": "1st Rank",
              "w": [
                "Dargāršti"
              ],
              "shield": "Spara"
            },
            "rest": {
              "label": "Other ranks",
              "w": [
                "Θanu"
              ],
              "shield": null
            }
          },
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Volleymaster",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Mixed Unit"
          ],
          "armors": {
            "Spara": {
              "v": 2,
              "move": -1,
              "vsStr": "−1 Armor against attacks of Strength 6+",
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater. -1 Armor while the unit has a Run or Flee Action Token",
              "grants": [
                "Pavise"
              ],
              "runflee": -1
            }
          },
          "weapons": {
            "Dargāršti": [
              "8",
              "5",
              "6",
              "Reach (1)"
            ],
            "Θanu": [
              "24”",
              "6",
              "4",
              "Recurve Bow, Direct Fire"
            ],
            "Akīnakah Kamna": [
              "1",
              "6",
              "5",
              ""
            ]
          },
          "frontArcArmor": true
        },
        {
          "id": "kardaka",
          "name": "Kardakā",
          "type": "Warrior",
          "desc": "armored levy infantry",
          "move": 6,
          "training": 4,
          "points": 11,
          "comps": [
            [
              4,
              6
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Dargāršti"
          ],
          "gear": [
            "Akīnakah Kamna"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Dargāršti spear",
                  "w": [
                    "Dargāršti"
                  ],
                  "c": 0
                },
                {
                  "name": "Aršti throwing spear",
                  "w": [
                    "Aršti"
                  ],
                  "c": 0
                },
                {
                  "name": "Akīnakah sword",
                  "w": [
                    "Akīnakah"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Heavy Shield (replaces Shield)",
              "kind": "add",
              "shield": "Heavy Shield",
              "c": 3
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  4
                ],
                [
                  "Taskmaster",
                  5
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  7
                ]
              ]
            }
          ],
          "rules": [
            "Levy"
          ],
          "weapons": {
            "Dargāršti": [
              "8",
              "5",
              "5",
              "Reach (1)"
            ],
            "Aršti": [
              "7 / 6”",
              "5",
              "5",
              "Throwing Weapon"
            ],
            "Akīnakah": [
              "2",
              "5",
              "5",
              "Thrusting Blade"
            ],
            "Akīnakah Kamna": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "anusiya",
          "name": "Anušiyā",
          "type": "Warrior",
          "desc": "the Immortals",
          "move": 6,
          "training": 7,
          "points": 28,
          "comps": [
            [
              3,
              5
            ],
            [
              2,
              4
            ]
          ],
          "equip": [
            "Θanu"
          ],
          "gear": [
            "Akīnakah"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Θanu bow",
                  "w": [
                    "Θanu"
                  ],
                  "c": 0
                },
                {
                  "name": "Dargāršti spear",
                  "w": [
                    "Dargāršti"
                  ],
                  "c": -4
                },
                {
                  "name": "Aršti throwing spear",
                  "w": [
                    "Aršti"
                  ],
                  "c": -5
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ],
                [
                  "Bowmaster",
                  13
                ],
                [
                  "Lord",
                  23
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Guard",
            "Disciplined"
          ],
          "weapons": {
            "Θanu": [
              "24”",
              "7",
              "4",
              "Recurve Bow, Direct Fire"
            ],
            "Dargāršti": [
              "8",
              "6",
              "6",
              "Reach (1)"
            ],
            "Aršti": [
              "7 / 6”",
              "6",
              "6",
              "Throwing Weapon"
            ],
            "Akīnakah": [
              "2",
              "6",
              "5",
              "Thrusting Blade"
            ]
          }
        },
        {
          "id": "anusiya-retinue",
          "name": "Anušiyā Retinue",
          "type": "Warrior",
          "desc": "the Immortals’ royal thousand",
          "move": 5,
          "training": 8,
          "points": 16,
          "comps": [
            [
              1,
              5
            ]
          ],
          "equip": [],
          "gear": [
            "Akīnakah"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [
            {
              "label": "Dargāršti spear",
              "kind": "add",
              "w": [
                "Dargāršti"
              ],
              "c": 1
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ]
            },
            {
              "req": true,
              "one": [
                [
                  "Army Standard Bearer",
                  40
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Commander",
                  56
                ]
              ]
            }
          ],
          "rules": [
            "Disciplined"
          ],
          "weapons": {
            "Dargāršti": [
              "8",
              "6",
              "6",
              "Reach (1)"
            ],
            "Akīnakah": [
              "2",
              "6",
              "5",
              "Thrusting Blade"
            ]
          }
        },
        {
          "id": "takabara",
          "name": "Takabārā",
          "type": "Light Warrior",
          "desc": "light levy infantry",
          "move": 7,
          "training": 5,
          "points": 12,
          "comps": [
            [
              3,
              4
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Dargāršti"
          ],
          "gear": [
            "Akīnakah Kamna"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Dargāršti spear",
                  "w": [
                    "Dargāršti"
                  ],
                  "c": 0
                },
                {
                  "name": "Aršti throwing spear",
                  "w": [
                    "Aršti"
                  ],
                  "c": 0
                },
                {
                  "name": "Fradaxšanā sling",
                  "w": [
                    "Fradaxšanā"
                  ],
                  "c": 4
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Ranger Captain",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Taskmaster",
                  5
                ]
              ]
            },
            {
              "one": [
                [
                  "Houndmaster",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Scout",
            "Levy"
          ],
          "weapons": {
            "Dargāršti": [
              "8",
              "5",
              "6",
              "Reach (1)"
            ],
            "Aršti": [
              "7 / 6”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Fradaxšanā": [
              "28”",
              "5",
              "4",
              "Wide Attack"
            ],
            "Akīnakah Kamna": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "asabara",
          "name": "Asabārā",
          "type": "Cavalry",
          "desc": "Persian cavalry",
          "move": 10,
          "training": 7,
          "points": 27,
          "comps": [
            [
              2,
              4
            ],
            [
              1,
              4
            ]
          ],
          "equip": [
            "Aršti"
          ],
          "gear": [
            "Akīnakah"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Aršti throwing spear",
                  "w": [
                    "Aršti"
                  ],
                  "c": 0
                },
                {
                  "name": "Dargāršti spear",
                  "w": [
                    "Dargāršti"
                  ],
                  "c": 0
                },
                {
                  "name": "Θanu bow",
                  "w": [
                    "Θanu"
                  ],
                  "c": 5
                }
              ]
            },
            {
              "label": "Medium Armor",
              "kind": "add",
              "body": "Medium Armor",
              "c": 3
            },
            {
              "label": "Shield",
              "kind": "add",
              "shield": "Shield",
              "c": 3
            },
            {
              "label": "Barding",
              "kind": "add",
              "barding": "Barding",
              "c": 3
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ],
                [
                  "Standard Bearer",
                  16
                ],
                [
                  "Lord",
                  23
                ]
              ]
            }
          ],
          "rules": [
            "Feign Charge"
          ],
          "weapons": {
            "Aršti": [
              "7 / 6”",
              "6",
              "6",
              "Throwing Weapon"
            ],
            "Dargāršti": [
              "8",
              "6",
              "6",
              ""
            ],
            "Θanu": [
              "24”",
              "6",
              "4",
              "Recurve Bow, Direct Fire"
            ],
            "Akīnakah": [
              "2",
              "6",
              "5",
              "Thrusting Blade"
            ]
          }
        },
        {
          "id": "asabara-retinue",
          "name": "Asabārā Retinue",
          "type": "Cavalry",
          "desc": "noble Persian cavalry",
          "move": 8,
          "training": 8,
          "points": 25,
          "comps": [
            [
              1,
              3
            ]
          ],
          "equip": [
            "Aršti"
          ],
          "gear": [
            "Akīnakah"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Aršti throwing spear",
                  "w": [
                    "Aršti"
                  ],
                  "c": 0
                },
                {
                  "name": "Dargāršti spear",
                  "w": [
                    "Dargāršti"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Medium Armor",
              "kind": "add",
              "body": "Medium Armor",
              "c": 4
            },
            {
              "label": "Shield",
              "kind": "add",
              "shield": "Shield",
              "c": 4
            },
            {
              "label": "Barding",
              "kind": "add",
              "barding": "Barding",
              "c": 4
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lead Captain",
                  16
                ],
                [
                  "Lord",
                  27
                ]
              ]
            },
            {
              "req": true,
              "one": [
                [
                  "Army Standard Bearer",
                  40
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Commander",
                  56
                ]
              ]
            }
          ],
          "rules": [
            "Feign Charge"
          ],
          "weapons": {
            "Aršti": [
              "7 / 6”",
              "6",
              "6",
              "Throwing Weapon"
            ],
            "Dargāršti": [
              "8",
              "6",
              "6",
              ""
            ],
            "Akīnakah": [
              "2",
              "7",
              "5",
              "Thrusting Blade"
            ]
          }
        },
        {
          "id": "baxtriya",
          "name": "Bāxtriya",
          "type": "Cavalry",
          "desc": "Bactrian heavy cavalry",
          "move": 10,
          "training": 6,
          "points": 23,
          "comps": [
            [
              2,
              4
            ],
            [
              2,
              3
            ]
          ],
          "equip": [
            "Dargāršti"
          ],
          "gear": [
            "Akīnakah"
          ],
          "body": "Medium Armor",
          "shield": null,
          "barding": "Barding",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ],
                [
                  "Tribal Leader",
                  19
                ]
              ]
            }
          ],
          "rules": [
            "Levy"
          ],
          "weapons": {
            "Dargāršti": [
              "8",
              "5",
              "6",
              ""
            ],
            "Akīnakah": [
              "2",
              "5",
              "5",
              "Thrusting Blade"
            ]
          }
        },
        {
          "id": "asagartiya",
          "name": "Asagartiyā",
          "type": "Light Cavalry",
          "desc": "Sagartian lasso riders",
          "move": 12,
          "training": 5,
          "points": 21,
          "comps": [
            [
              2,
              4
            ],
            [
              2,
              3
            ]
          ],
          "equip": [
            "Kamanda"
          ],
          "gear": [
            "Akīnakah Kamna"
          ],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  19
                ]
              ]
            },
            {
              "one": [
                [
                  "Birdmaster",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Feign Charge",
            "Scout",
            "Levy"
          ],
          "weapons": {
            "Kamanda": [
              "5”",
              "6",
              "-",
              "Throwing Weapon. On hit, increase the amount of Morale lost to Suppression from 1 to the enemy’s Training value. No Wound roll: instead, for each hit the unit makes 1 bonus Melee attack against that target with its Akīnakah Kamna, at -1 Accuracy, even if not in base contact. These are normal Melee attacks: the attacker’s usual Melee modifiers and Gain/Lose apply (not First Blood), and the target saves as against any Melee attack. Their Damage counts as Shooting Damage. A unit Locked in Combat may throw it only at a unit it is Locked with. Ignores Evasion."
            ],
            "Akīnakah Kamna": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "saka",
          "name": "Sakā",
          "type": "Light Cavalry",
          "desc": "Saka horse archers",
          "move": 12,
          "training": 5,
          "points": 36,
          "comps": [
            [
              2,
              4
            ],
            [
              2,
              3
            ]
          ],
          "equip": [
            "Θanu"
          ],
          "gear": [
            "Akīnakah Kamna"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Θanu bow",
                  "w": [
                    "Θanu"
                  ],
                  "c": 0
                },
                {
                  "name": "Sagaris axe",
                  "w": [
                    "Sagaris"
                  ],
                  "c": -4
                },
                {
                  "name": "Aršti throwing spear",
                  "w": [
                    "Aršti"
                  ],
                  "c": -5
                }
              ]
            },
            {
              "label": "Shield",
              "kind": "add",
              "shield": "Shield",
              "c": 1
            },
            {
              "label": "Barding",
              "kind": "add",
              "barding": "Barding",
              "c": 3
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ],
                [
                  "Tribal Leader",
                  19
                ]
              ]
            },
            {
              "one": [
                [
                  "Birdmaster",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Feign Retreat",
            "Scout",
            "Parthian Shot",
            "Levy"
          ],
          "weapons": {
            "Θanu": [
              "24”",
              "7",
              "4",
              "Recurve Bow, Direct Fire"
            ],
            "Sagaris": [
              "3",
              "4",
              "5",
              "Cleaving Blade (4)"
            ],
            "Aršti": [
              "7 / 6”",
              "6",
              "6",
              "Throwing Weapon"
            ],
            "Akīnakah Kamna": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "ratha",
          "name": "Raθā",
          "type": "Chariot",
          "desc": "chariots",
          "move": 10,
          "training": 6,
          "points": 79,
          "comps": [
            [
              1,
              4
            ],
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 1,
            "horses": 2
          },
          "equip": [
            "Θanu",
            "Horses"
          ],
          "gear": [
            "Akīnakah Kamna"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [
            {
              "label": "Crew weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Θanu bow",
                  "w": [
                    "Θanu",
                    "Horses"
                  ],
                  "c": 0
                },
                {
                  "name": "Aršti throwing spear",
                  "w": [
                    "Aršti",
                    "Horses"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Standard Bearer",
                  20
                ]
              ]
            }
          ],
          "rules": [
            "Feign Charge"
          ],
          "weapons": {
            "Θanu": [
              "24”",
              "7",
              "4",
              "2 Attacks. Recurve Bow, Direct Fire"
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "2 Attacks, can only use on Charge. May be used in conjunction with Aršti"
            ],
            "Aršti": [
              "6 / 6”",
              "6",
              "6",
              "1 Attack Melee, 2 Attacks Shooting. Throwing Weapon"
            ],
            "Akīnakah Kamna": [
              "1",
              "5",
              "5",
              "1 Attack, cannot be used on Charge"
            ]
          }
        },
        {
          "id": "ratha-retinue",
          "name": "Raθā Retinue",
          "type": "Chariot",
          "desc": "the king’s chariots",
          "move": 10,
          "training": 8,
          "points": 133,
          "comps": [
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 2,
            "horses": 4
          },
          "equip": [
            "Aršti",
            "Horses"
          ],
          "gear": [
            "Akīnakah"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [
            {
              "label": "Crew weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Aršti throwing spear",
                  "w": [
                    "Aršti",
                    "Horses"
                  ],
                  "c": 0
                },
                {
                  "name": "Dargāršti spear",
                  "w": [
                    "Dargāršti",
                    "Horses"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Commander",
                  43
                ],
                [
                  "Lord",
                  20
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Aršti": [
              "6 / 6”",
              "6",
              "6",
              "2 Attacks Melee, 3 Attacks Shooting. Throwing Weapon"
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "4 Attacks, can only use on Charge. May be used in conjunction with Aršti or Dargāršti"
            ],
            "Dargāršti": [
              "7",
              "6",
              "6",
              "3 Attacks"
            ],
            "Akīnakah": [
              "1",
              "6",
              "5",
              "2 Attacks, cannot be used on Charge. Thrusting Blade"
            ]
          }
        },
        {
          "id": "ratha-apaxsa",
          "name": "Raθā-Dāça",
          "type": "Chariot",
          "desc": "scythed chariots",
          "move": 12,
          "training": 7,
          "points": 92,
          "comps": [
            [
              1,
              3
            ],
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 0,
            "horses": 2
          },
          "equip": [
            "Dāça",
            "Horses"
          ],
          "gear": [
            "Akīnakah"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [
            {
              "label": "Driver: Aršti throwing spear",
              "kind": "add",
              "w": [
                "Aršti"
              ],
              "c": 5
            }
          ],
          "chars": [],
          "rules": [
            "Stampede",
            "Suicidal",
            "Terrify All"
          ],
          "weapons": {
            "Dāça": [
              "12",
              "9",
              "6",
              "2 Attacks, can only be used on Charge. Sunder (2). Before rolling to hit, each enemy unit in the Melee takes a Fear Test for each Raθā-Dāça unit using the Dāça against it. Failing has no other effect; against units that pass, this weapon has Accuracy 5. The models that attacked with it are destroyed after the Melee’s Damage is worked out: this costs Army Morale through the Health table as normal, but causes no Break Test and does not count as Damage when deciding who won the Melee."
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "2 Attacks, can only use on Charge. May be used in conjunction with Dāça"
            ],
            "Aršti": [
              "6 / 6”",
              "6",
              "6",
              "1 Attack Melee, 2 Attacks Shooting. Throwing Weapon"
            ],
            "Akīnakah": [
              "1",
              "6",
              "5",
              "1 Attack, cannot be used on Charge. Thrusting Blade"
            ]
          }
        }
      ]
    },
    {
      "id": "greek",
      "name": "Classical Greece",
      "units": [
        {
          "id": "hoplitai",
          "name": "Hoplîtai",
          "type": "Warrior",
          "desc": "citizen hoplites",
          "move": 6,
          "training": 7,
          "points": 24,
          "comps": [
            [
              4,
              6
            ],
            [
              4,
              5
            ]
          ],
          "equip": [
            "Dóry"
          ],
          "gear": [
            "Xíphos"
          ],
          "body": "Light Armor",
          "shield": "Heavy Shield",
          "opts": [
            {
              "label": "Sidearm",
              "kind": "swap",
              "choices": [
                {
                  "name": "Xíphos sword",
                  "gear": [
                    "Xíphos"
                  ],
                  "c": 0
                },
                {
                  "name": "Kopís sword",
                  "gear": [
                    "Kopís"
                  ],
                  "c": 1
                },
                {
                  "name": "Lakōnikón Xíphos",
                  "gear": [
                    "Lakōnikón Xíphos"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Rear Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Phalanx"
          ],
          "weapons": {
            "Dóry": [
              "10",
              "5",
              "6",
              "Reach (1), Unwieldy (1)"
            ],
            "Kopís": [
              "4",
              "4",
              "5",
              "Cleaving Blade (3)"
            ],
            "Lakōnikón Xíphos": [
              "2",
              "6",
              "6",
              "Parrying Blade"
            ],
            "Xíphos": [
              "3",
              "5",
              "6",
              "Parrying Blade"
            ]
          }
        },
        {
          "id": "hoplitai-retinue",
          "name": "Hoplîtai Retinue",
          "type": "Warrior",
          "desc": "the general’s hoplites",
          "move": 5,
          "training": 8,
          "points": 20,
          "comps": [
            [
              1,
              5
            ]
          ],
          "equip": [
            "Dóry"
          ],
          "gear": [
            "Xíphos"
          ],
          "body": "Light Armor",
          "shield": "Heavy Shield",
          "opts": [
            {
              "label": "Sidearm",
              "kind": "swap",
              "choices": [
                {
                  "name": "Xíphos sword",
                  "gear": [
                    "Xíphos"
                  ],
                  "c": 0
                },
                {
                  "name": "Kopís sword",
                  "gear": [
                    "Kopís"
                  ],
                  "c": 0
                },
                {
                  "name": "Lakōnikón Xíphos",
                  "gear": [
                    "Lakōnikón Xíphos"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Army Musician",
                  80
                ],
                [
                  "Commander",
                  56
                ]
              ],
              "req": true
            }
          ],
          "rules": [
            "Disciplined"
          ],
          "weapons": {
            "Dóry": [
              "10",
              "6",
              "6",
              "Reach (1), Unwieldy (1)"
            ],
            "Kopís": [
              "4",
              "5",
              "5",
              "Cleaving Blade (3)"
            ],
            "Lakōnikón Xíphos": [
              "2",
              "7",
              "6",
              "Parrying Blade"
            ],
            "Xíphos": [
              "3",
              "6",
              "6",
              "Parrying Blade"
            ]
          }
        },
        {
          "id": "hieros-lochos",
          "name": "Hieròs Lóchos",
          "type": "Warrior",
          "desc": "the Sacred Band",
          "move": 6,
          "training": 8,
          "points": 30,
          "comps": [
            [
              4,
              5
            ],
            [
              3,
              6
            ]
          ],
          "equip": [
            "Dóry"
          ],
          "gear": [
            "Xíphos"
          ],
          "body": "Light Armor",
          "shield": "Heavy Shield",
          "opts": [
            {
              "label": "Sidearm",
              "kind": "swap",
              "choices": [
                {
                  "name": "Xíphos sword",
                  "gear": [
                    "Xíphos"
                  ],
                  "c": 0
                },
                {
                  "name": "Kopís sword",
                  "gear": [
                    "Kopís"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Rear Captain",
                  8
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Musician",
                  12
                ]
              ]
            }
          ],
          "rules": [
            "Phalanx",
            "Disciplined"
          ],
          "custom": {
            "Sacred Band": "When this unit reaches Half Strength, it gains Frenzy and Suicidal for the rest of the battle."
          },
          "weapons": {
            "Dóry": [
              "10",
              "6",
              "6",
              "Reach (1), Unwieldy (1)"
            ],
            "Kopís": [
              "4",
              "5",
              "5",
              "Cleaving Blade (3)"
            ],
            "Xíphos": [
              "3",
              "6",
              "6",
              "Parrying Blade"
            ]
          }
        },
        {
          "id": "peltastai",
          "name": "Peltastaí",
          "type": "Light Warrior",
          "desc": "javelin-armed light infantry",
          "move": 7,
          "training": 5,
          "points": 17,
          "comps": [
            [
              2,
              5
            ],
            [
              2,
              4
            ]
          ],
          "equip": [
            "Akóntion"
          ],
          "gear": [
            "Encheirídion"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Light Armor",
              "kind": "add",
              "body": "Light Armor",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Scout",
            "Surefooted (Stony Plain)"
          ],
          "weapons": {
            "Akóntion": [
              "6 / 10”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Encheirídion": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "toxotai",
          "name": "Toxótai",
          "type": "Light Warrior",
          "desc": "archers",
          "move": 7,
          "training": 5,
          "points": 21,
          "comps": [
            [
              4,
              4
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Tóxon"
          ],
          "gear": [
            "Encheirídion"
          ],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Shield",
              "kind": "add",
              "shield": "Shield",
              "c": 1
            },
            {
              "label": "Light Armor",
              "kind": "add",
              "body": "Light Armor",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Volleymaster",
                  11
                ],
                [
                  "Bowmaster",
                  13
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Tóxon": [
              "24”",
              "5",
              "4",
              "Direct Fire"
            ],
            "Encheirídion": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "sphendonetai",
          "name": "Sphendonêtai",
          "type": "Skirmishing Warrior",
          "desc": "expert slingers",
          "move": 7,
          "training": 5,
          "points": 32,
          "range": [
            4,
            10
          ],
          "equip": [
            "Sphendónē"
          ],
          "gear": [
            "Encheirídion"
          ],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Ranger Captain",
                  8
                ],
                [
                  "Volleymaster",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Syrízousa Molybdís": "For each pair of successful hits with the Sphendónē, the defending player loses an additional 1 Army Morale due to Suppression."
          },
          "weapons": {
            "Sphendónē": [
              "28”",
              "6",
              "4",
              "Wide Attack"
            ],
            "Encheirídion": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "psiloi",
          "name": "Psiloí",
          "type": "Skirmishing Warrior",
          "desc": "unarmored skirmishers",
          "move": 7,
          "training": 5,
          "points": 18,
          "range": [
            6,
            12
          ],
          "equip": [
            "Akóntion"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Akóntion javelins",
                  "w": [
                    "Akóntion"
                  ],
                  "c": 0
                },
                {
                  "name": "Sphendónē sling",
                  "w": [
                    "Sphendónē"
                  ],
                  "c": 4
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Ranger Captain",
                  8
                ],
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Ambush"
          ],
          "custom": {
            "Syrízousa Molybdís": "For each pair of successful hits with the Sphendónē, the defending player loses an additional 1 Army Morale due to Suppression."
          },
          "weapons": {
            "Akóntion": [
              "6 / 10”",
              "5",
              "5",
              "Throwing Weapon"
            ],
            "Sphendónē": [
              "28”",
              "5",
              "4",
              "Wide Attack"
            ]
          }
        },
        {
          "id": "hippeis",
          "name": "Hippeîs",
          "type": "Cavalry",
          "desc": "citizen cavalry",
          "move": 12,
          "training": 6,
          "points": 20,
          "comps": [
            [
              2,
              4
            ],
            [
              2,
              3
            ]
          ],
          "equip": [
            "Dóry"
          ],
          "gear": [
            "Xíphos"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [
            {
              "label": "Sidearm",
              "kind": "swap",
              "choices": [
                {
                  "name": "Xíphos sword",
                  "gear": [
                    "Xíphos"
                  ],
                  "c": 0
                },
                {
                  "name": "Kopís sword",
                  "gear": [
                    "Kopís"
                  ],
                  "c": 1
                }
              ]
            },
            {
              "label": "Shield",
              "kind": "add",
              "shield": "Shield",
              "c": 3
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ],
                [
                  "Musician",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Feign Charge",
            "Scout"
          ],
          "weapons": {
            "Dóry": [
              "10",
              "5",
              "6",
              ""
            ],
            "Kopís": [
              "4",
              "4",
              "5",
              "Cleaving Blade (3)"
            ],
            "Xíphos": [
              "3",
              "5",
              "6",
              "Parrying Blade"
            ]
          }
        },
        {
          "id": "hippeis-retinue",
          "name": "Hippeîs Retinue",
          "type": "Cavalry",
          "desc": "the general’s cavalry",
          "move": 10,
          "training": 7,
          "points": 29,
          "comps": [
            [
              2,
              2
            ]
          ],
          "equip": [
            "Dóry"
          ],
          "gear": [
            "Xíphos"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [
            {
              "label": "Sidearm",
              "kind": "swap",
              "choices": [
                {
                  "name": "Xíphos sword",
                  "gear": [
                    "Xíphos"
                  ],
                  "c": 0
                },
                {
                  "name": "Kopís sword",
                  "gear": [
                    "Kopís"
                  ],
                  "c": 1
                }
              ]
            },
            {
              "label": "Shield",
              "kind": "add",
              "shield": "Shield",
              "c": 4
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  16
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Commander",
                  56
                ]
              ],
              "req": true
            }
          ],
          "rules": [
            "Feign Charge",
            "Disciplined"
          ],
          "weapons": {
            "Dóry": [
              "10",
              "6",
              "6",
              ""
            ],
            "Kopís": [
              "4",
              "5",
              "5",
              "Cleaving Blade (3)"
            ],
            "Xíphos": [
              "3",
              "6",
              "6",
              "Parrying Blade"
            ]
          }
        }
      ]
    },
    {
      "id": "alexander",
      "name": "Armies of Alexander",
      "retinueMax": {
        "Commander": 2
      },
      "units": [
        {
          "id": "pezhetairoi",
          "name": "Pezhétairoi",
          "type": "Warrior",
          "desc": "the Foot Companions, Macedonian pikemen",
          "move": 6,
          "training": 6,
          "points": 18,
          "comps": [
            [
              5,
              6
            ],
            [
              4,
              5
            ]
          ],
          "equip": [
            "Sárisa"
          ],
          "gear": [
            "Xíphos"
          ],
          "body": "Light Armor",
          "shield": "Makedonikḗ Aspís",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Rear Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Phalanx"
          ],
          "armors": {
            "Makedonikḗ Aspís": {
              "v": 1,
              "text": "Hung from the neck and shoulder, leaving both hands for the sarissa. Does not gain +1 Armor from a Hold Action Token"
            }
          },
          "weapons": {
            "Sárisa": [
              "13",
              "5",
              "5",
              "Reach (2), Unwieldy (2)"
            ],
            "Xíphos": [
              "3",
              "5",
              "6",
              "Parrying Blade"
            ]
          }
        },
        {
          "id": "hypaspistai",
          "name": "Hypaspistaí",
          "type": "Warrior",
          "desc": "elite guard infantry",
          "move": 6,
          "training": 7,
          "points": 19,
          "comps": [
            [
              4,
              5
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Dóry"
          ],
          "gear": [
            "Xíphos"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Rear Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Guard"
          ],
          "weapons": {
            "Dóry": [
              "10",
              "5",
              "6",
              "Reach (1), Unwieldy (1)"
            ],
            "Xíphos": [
              "3",
              "5",
              "6",
              "Parrying Blade"
            ]
          }
        },
        {
          "id": "agema-retinue",
          "name": "Agēma Retinue",
          "type": "Warrior",
          "desc": "royal guard infantry",
          "move": 5,
          "training": 8,
          "points": 19,
          "comps": [
            [
              2,
              4
            ]
          ],
          "equip": [
            "Dóry"
          ],
          "gear": [
            "Xíphos"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ],
                [
                  "Lord",
                  27
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Army Standard Bearer",
                  40
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Commander",
                  56
                ]
              ],
              "req": true
            }
          ],
          "rules": [
            "Disciplined"
          ],
          "custom": {
            "Leading from the Front": "While this unit includes a Commander and has a Charge Action Token, +1 to Initiative rolls. Does not stack with itself.",
            "Two Wings": "Your army may include 2 Commanders: one in the Agēma Retinue and one in the Basilikḕ Ílē Retinue. Only one of them adds +1 to your Initiative rolls."
          },
          "weapons": {
            "Dóry": [
              "10",
              "6",
              "6",
              "Reach (1), Unwieldy (1)"
            ],
            "Xíphos": [
              "3",
              "6",
              "6",
              "Parrying Blade"
            ]
          }
        },
        {
          "id": "argyraspides",
          "name": "Argyráspides",
          "type": "Warrior",
          "desc": "the Silver Shields, veteran pikemen",
          "move": 6,
          "training": 7,
          "points": 21,
          "comps": [
            [
              4,
              5
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Sárisa"
          ],
          "gear": [
            "Xíphos"
          ],
          "body": "Light Armor",
          "shield": "Makedonikḗ Aspís",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Rear Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Phalanx",
            "Disciplined"
          ],
          "armors": {
            "Makedonikḗ Aspís": {
              "v": 1,
              "text": "Hung from the neck and shoulder, leaving both hands for the sarissa. Does not gain +1 Armor from a Hold Action Token"
            }
          },
          "weapons": {
            "Sárisa": [
              "13",
              "6",
              "5",
              "Reach (2), Unwieldy (2)"
            ],
            "Xíphos": [
              "3",
              "6",
              "6",
              "Parrying Blade"
            ]
          }
        },
        {
          "id": "thureophoroi",
          "name": "Thureophóroi",
          "type": "Light Warrior",
          "desc": "medium infantry with spears and javelins",
          "move": 7,
          "training": 5,
          "points": 15,
          "comps": [
            [
              4,
              4
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Lónchē",
            "Akóntion"
          ],
          "gear": [
            "Xíphos"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Light Armor",
              "kind": "add",
              "body": "Light Armor",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Panoplía": "This unit uses only its Lónchē while it has a Hold Action Token, only its Xíphos while it has a Charge Action Token, and only its Akóntion otherwise."
          },
          "weapons": {
            "Lónchē": [
              "8",
              "5",
              "6",
              "Reach (1)"
            ],
            "Akóntion": [
              "6 / 10”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Xíphos": [
              "3",
              "6",
              "6",
              "Parrying Blade"
            ]
          }
        },
        {
          "id": "agrianes",
          "name": "Agriânes",
          "type": "Skirmishing Warrior",
          "desc": "Agrianian javelin skirmishers",
          "move": 7,
          "training": 6,
          "points": 28,
          "range": [
            6,
            12
          ],
          "equip": [
            "Akóntion"
          ],
          "gear": [
            "Encheirídion"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Ranger Captain",
                  8
                ],
                [
                  "Skirmish Captain",
                  11
                ],
                [
                  "Tribal Leader",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Scout",
            "Surefooted (Stony Plain, Woodland)"
          ],
          "weapons": {
            "Akóntion": [
              "6 / 10”",
              "6",
              "6",
              "Throwing Weapon"
            ],
            "Encheirídion": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "hetairoi",
          "name": "Hetaîroi",
          "type": "Cavalry",
          "desc": "the Companions, Macedonian heavy cavalry",
          "move": 12,
          "training": 7,
          "points": 24,
          "comps": [
            [
              2,
              4
            ],
            [
              2,
              3
            ]
          ],
          "equip": [
            "Xystón"
          ],
          "gear": [
            "Kopís"
          ],
          "body": "Medium Armor",
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Xystón": [
              "11",
              "5",
              "6",
              ""
            ],
            "Kopís": [
              "4",
              "4",
              "5",
              "Cleaving Blade (3)"
            ]
          }
        },
        {
          "id": "basilike-ile-retinue",
          "name": "Basilikḕ Ílē Retinue",
          "type": "Cavalry",
          "desc": "Alexander’s own Companion squadron",
          "move": 10,
          "training": 8,
          "points": 30,
          "comps": [
            [
              1,
              4
            ]
          ],
          "equip": [
            "Xystón"
          ],
          "gear": [
            "Kopís"
          ],
          "body": "Medium Armor",
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  16
                ],
                [
                  "Lord",
                  27
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Army Standard Bearer",
                  40
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Commander",
                  56
                ]
              ],
              "req": true
            }
          ],
          "rules": [],
          "custom": {
            "Leading from the Front": "While this unit includes a Commander and has a Charge Action Token, +1 to Initiative rolls. Does not stack with itself.",
            "Two Wings": "Your army may include 2 Commanders: one in the Agēma Retinue and one in the Basilikḕ Ílē Retinue. Only one of them adds +1 to your Initiative rolls."
          },
          "weapons": {
            "Xystón": [
              "11",
              "6",
              "6",
              ""
            ],
            "Kopís": [
              "4",
              "5",
              "5",
              "Cleaving Blade (3)"
            ]
          }
        },
        {
          "id": "thessaloi-hippeis",
          "name": "Thessaloì Hippeîs",
          "type": "Cavalry",
          "desc": "Thessalian cavalry",
          "move": 12,
          "training": 7,
          "points": 28,
          "comps": [
            [
              2,
              4
            ],
            [
              2,
              3
            ]
          ],
          "equip": [
            "Xystón"
          ],
          "gear": [
            "Kopís"
          ],
          "body": "Medium Armor",
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Feign Charge"
          ],
          "custom": {
            "Rhombus": "The first turn this unit makes in each activation costs no Move Allowance. When it Charges, it may make two turns instead of one, and the first is free."
          },
          "weapons": {
            "Xystón": [
              "11",
              "5",
              "6",
              ""
            ],
            "Kopís": [
              "4",
              "4",
              "5",
              "Cleaving Blade (3)"
            ]
          }
        },
        {
          "id": "prodromoi",
          "name": "Pródromoi",
          "type": "Light Cavalry",
          "desc": "lancer scouts",
          "move": 12,
          "training": 6,
          "points": 21,
          "comps": [
            [
              2,
              4
            ],
            [
              2,
              3
            ]
          ],
          "equip": [
            "Sárisa"
          ],
          "gear": [
            "Kopís"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Scout",
            "Feign Charge"
          ],
          "weapons": {
            "Sárisa": [
              "12",
              "5",
              "6",
              "Unwieldy (1)"
            ],
            "Kopís": [
              "4",
              "4",
              "5",
              "Cleaving Blade (3)"
            ]
          }
        },
        {
          "id": "tarantinoi",
          "name": "Tarantînoi",
          "type": "Skirmishing Cavalry",
          "desc": "javelin horsemen",
          "move": 14,
          "training": 5,
          "points": 27,
          "range": [
            5,
            8
          ],
          "equip": [
            "Akóntion"
          ],
          "gear": [
            "Encheirídion"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Feign Retreat"
          ],
          "weapons": {
            "Akóntion": [
              "6 / 10”",
              "6",
              "6",
              "Throwing Weapon"
            ],
            "Encheirídion": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "elephantes",
          "name": "Eléphantes",
          "type": "Elephant",
          "desc": "war elephants with towers",
          "move": 8,
          "training": 6,
          "points": 147,
          "comps": [
            [
              1,
              2
            ]
          ],
          "crew": {
            "mahout": 1,
            "crew": 2
          },
          "equip": [
            "Tóxon",
            "Elephant"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "1 Additional Crewman",
              "kind": "add",
              "crewPlus": 1,
              "c": 16
            },
            {
              "label": "Crew weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Tóxon bow",
                  "w": [
                    "Tóxon",
                    "Elephant"
                  ],
                  "c": 0
                },
                {
                  "name": "Dóry spear",
                  "w": [
                    "Dóry",
                    "Elephant"
                  ],
                  "c": 7
                },
                {
                  "name": "Akóntion javelins",
                  "w": [
                    "Akóntion",
                    "Elephant"
                  ],
                  "c": 11
                }
              ]
            }
          ],
          "chars": [],
          "rules": [
            "Terrify Non-Elephant"
          ],
          "custom": {
            "Pýrgos": "The crew's Shooting attacks are not blocked by Closed Order units, friendly or enemy."
          },
          "weapons": {
            "Tóxon": [
              "24”",
              "6",
              "4",
              "1 attack per Crewman, plus 1. Direct Fire"
            ],
            "Elephant": [
              "10",
              "5",
              "8",
              "1 attack. 2 extra attacks on Charge. Sunder (1)"
            ],
            "Dóry": [
              "5",
              "6",
              "6",
              "1 attack per Crewman"
            ],
            "Akóntion": [
              "4 / 8”",
              "6",
              "6",
              "1 attack per Crewman, plus 1 if Shooting. Throwing Weapon"
            ]
          }
        },
        {
          "id": "oxybeleis",
          "name": "Oxybeleîs",
          "type": "Light Warmachine",
          "desc": "light bolt-thrower",
          "move": 5,
          "training": 6,
          "points": 8,
          "engine": 133,
          "engineUS": 3,
          "range": [
            3,
            6
          ],
          "equip": [
            "Oxybelḗs"
          ],
          "gear": [
            "Encheirídion"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Oxybelḗs": [
              "40”",
              "6",
              "7",
              "1 Attack. Direct Fire, Piercing Shot (1), Sunder (2), Massive Suppression (5), Cumbersome"
            ],
            "Encheirídion": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        }
      ]
    },
    {
      "id": "qin",
      "name": "Qin China",
      "retinueMax": {
        "Army Musician": 2
      },
      "units": [
        {
          "id": "krap-tsut",
          "name": "Krap Tsut",
          "type": "Warrior",
          "desc": "armored dagger-axe infantry",
          "move": 6,
          "training": 6,
          "points": 13,
          "comps": [
            [
              4,
              5
            ]
          ],
          "equip": [
            "Kwaj"
          ],
          "gear": [],
          "body": "Light Armor",
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Kwaj dagger-axe",
                  "w": [
                    "Kwaj"
                  ],
                  "c": 0
                },
                {
                  "name": "Krak halberd",
                  "w": [
                    "Krak"
                  ],
                  "c": 1
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Rear Captain",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  13
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Kwaj": [
              "7",
              "5",
              "5",
              "Reach (1), Hooking"
            ],
            "Krak": [
              "8",
              "4",
              "6",
              "Reach (1), Hooking"
            ]
          }
        },
        {
          "id": "rang-trung-retinue",
          "name": "Rang Trung Retinue",
          "type": "Warrior",
          "desc": "palace guard",
          "move": 5,
          "training": 8,
          "points": 23,
          "comps": [
            [
              1,
              5
            ]
          ],
          "equip": [
            "Do"
          ],
          "gear": [
            "Skrams"
          ],
          "body": "Medium Armor",
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Do pole weapon",
                  "w": [
                    "Do"
                  ],
                  "c": 0
                },
                {
                  "name": "Krak halberd",
                  "w": [
                    "Krak"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ]
            },
            {
              "req": true,
              "one": [
                [
                  "Commander",
                  56
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Army Standard Bearer",
                  40
                ]
              ]
            }
          ],
          "rules": [
            "Tactician",
            "Disciplined"
          ],
          "custom": {
            "Drums and Gongs": "Your army may include up to 2 Army Musicians, each in a different Rang Trung Retinue or Ka Ləngs Retinue. If it includes two, each affects only friendly units within 18” of it, and only one of them adds +1 to your Initiative rolls."
          },
          "weapons": {
            "Do": [
              "6",
              "5",
              "5",
              "Sunder (2)"
            ],
            "Krak": [
              "8",
              "5",
              "6",
              "Reach (1), Hooking"
            ],
            "Skrams": [
              "4",
              "6",
              "5",
              "Thrusting Blade"
            ]
          }
        },
        {
          "id": "nga-tsut",
          "name": "Nga Tsut",
          "type": "Warrior",
          "desc": "mixed polearm squads",
          "move": 6,
          "training": 5,
          "points": 11,
          "comps": [
            [
              4,
              5
            ]
          ],
          "equip": [
            "Mu",
            "Kwaj"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "mixed": {
            "front": {
              "label": "Ranks 1 and 3",
              "w": [
                "Mu"
              ],
              "shield": null
            },
            "rest": {
              "label": "Ranks 2 and 4",
              "w": [
                "Kwaj"
              ],
              "shield": null
            }
          },
          "mixedLayout": "alternate",
          "opts": [
            {
              "label": "Ranks 1 and 3",
              "kind": "swap",
              "part": "front",
              "choices": [
                {
                  "name": "Mu spear",
                  "w": [
                    "Mu"
                  ],
                  "c": 0
                },
                {
                  "name": "Paj sword-staff",
                  "w": [
                    "Paj"
                  ],
                  "c": 1
                }
              ]
            },
            {
              "label": "Ranks 2 and 4",
              "kind": "swap",
              "part": "rest",
              "choices": [
                {
                  "name": "Kwaj dagger-axe",
                  "w": [
                    "Kwaj"
                  ],
                  "c": 0
                },
                {
                  "name": "Krak halberd",
                  "w": [
                    "Krak"
                  ],
                  "c": 1
                }
              ]
            },
            {
              "label": "Light Armor",
              "kind": "add",
              "body": "Light Armor",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  5
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Mixed Unit"
          ],
          "weapons": {
            "Mu": [
              "8",
              "5",
              "5",
              "Reach (1)"
            ],
            "Kwaj": [
              "7",
              "5",
              "5",
              "Reach (1), Hooking"
            ],
            "Paj": [
              "10",
              "5",
              "5",
              "Reach (1), Unwieldy (1)"
            ],
            "Krak": [
              "8",
              "4",
              "6",
              "Reach (1), Hooking"
            ]
          }
        },
        {
          "id": "geng-da",
          "name": "Geng Da",
          "type": "Warrior",
          "desc": "convict laborers",
          "move": 6,
          "training": 4,
          "points": 8,
          "comps": [
            [
              5,
              5
            ]
          ],
          "equip": [
            "Kwaj"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Taskmaster",
                  5
                ]
              ]
            },
            {
              "one": [
                [
                  "Lead Captain",
                  4
                ]
              ]
            }
          ],
          "rules": [
            "Levy"
          ],
          "custom": {
            "Pardon": "The first time this unit wins a Melee in which it is your only unit, it is Pardoned: place a Pardon token beside it. A Pardoned unit no longer suffers Damage from its Taskmaster."
          },
          "weapons": {
            "Kwaj": [
              "7",
              "4",
              "5",
              "Reach (1), Hooking"
            ]
          }
        },
        {
          "id": "kwat-trang",
          "name": "Kwat Trang",
          "type": "Warrior",
          "desc": "crossbowmen",
          "move": 6,
          "training": 5,
          "points": 25,
          "comps": [
            [
              4,
              5
            ]
          ],
          "equip": [
            "Na"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Light Armor",
              "kind": "add",
              "body": "Light Armor",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  5
                ]
              ]
            },
            {
              "one": [
                [
                  "Bowmaster",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Na": [
              "28”",
              "5",
              "5",
              "Direct Fire, Sunder (1), Braced Shot"
            ]
          }
        },
        {
          "id": "dzen-phong",
          "name": "Dzen Pong",
          "type": "Skirmishing Warrior",
          "desc": "vanguard archers",
          "move": 7,
          "training": 5,
          "points": 23,
          "range": [
            8,
            15
          ],
          "equip": [
            "Kwəng"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Kwəng bow",
                  "w": [
                    "Kwəng"
                  ],
                  "c": 0
                },
                {
                  "name": "Na crossbow",
                  "w": [
                    "Na"
                  ],
                  "c": 5
                }
              ]
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Volleymaster",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Kwəng": [
              "24”",
              "5",
              "4",
              "Direct Fire"
            ],
            "Na": [
              "28”",
              "5",
              "5",
              "Direct Fire, Sunder (1), Braced Shot"
            ]
          }
        },
        {
          "id": "brak-qhraq-lej",
          "name": "Brak Kra Ləj",
          "type": "Skirmishing Warrior",
          "desc": "Ba tiger hunters",
          "move": 7,
          "training": 5,
          "points": 37,
          "range": [
            8,
            15
          ],
          "equip": [
            "Truk Na"
          ],
          "gear": [
            "Mu"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Bowmaster",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Ambush",
            "Surefooted (Woodland)"
          ],
          "weapons": {
            "Truk Na": [
              "20”",
              "5",
              "5",
              "Direct Fire, Sunder (1), Braced Shot"
            ],
            "Mu": [
              "8",
              "5",
              "5",
              "Reach (1)"
            ]
          }
        },
        {
          "id": "gajs-sreq",
          "name": "Gajs Srə",
          "type": "Light Cavalry",
          "desc": "crossbow cavalry",
          "move": 12,
          "training": 6,
          "points": 36,
          "comps": [
            [
              2,
              5
            ]
          ],
          "equip": [
            "Na"
          ],
          "gear": [
            "Skrams"
          ],
          "body": "Light Armor",
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Na crossbow",
                  "w": [
                    "Na"
                  ],
                  "c": 0
                },
                {
                  "name": "Kwəng bow",
                  "w": [
                    "Kwəng"
                  ],
                  "c": -3
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Bowmaster",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  13
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Na": [
              "20”",
              "5",
              "5",
              "Direct Fire, Sunder (1), Braced Shot"
            ],
            "Kwəng": [
              "20”",
              "5",
              "4",
              "Direct Fire"
            ],
            "Skrams": [
              "4",
              "5",
              "5",
              "Thrusting Blade"
            ]
          }
        },
        {
          "id": "lengs",
          "name": "Ləngs",
          "type": "Chariot",
          "desc": "four-horse war chariots",
          "move": 10,
          "training": 6,
          "points": 114,
          "comps": [
            [
              1,
              3
            ],
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 2,
            "horses": 4
          },
          "equip": [
            "Kwəng",
            "Krak",
            "Horses"
          ],
          "gear": [
            "Skrams"
          ],
          "body": "Kəj",
          "shield": null,
          "armors": {
            "Kəj": {
              "v": 1,
              "shoot": 1,
              "text": "+1 Armor against Shooting attacks"
            }
          },
          "opts": [
            {
              "label": "Crew weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Kwəng bow",
                  "w": [
                    "Kwəng",
                    "Krak",
                    "Horses"
                  ],
                  "c": 0
                },
                {
                  "name": "Na crossbow",
                  "w": [
                    "Na",
                    "Krak",
                    "Horses"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Standard Bearer",
                  20
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  16
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Kwəng": [
              "20”",
              "5",
              "4",
              "1 Attack, plus 1 if the unit has a Hold Token. Direct Fire"
            ],
            "Krak": [
              "7",
              "5",
              "6",
              "1 Attack. Hooking"
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "4 Attacks, can only use on Charge. May be used in conjunction with the Krak"
            ],
            "Na": [
              "20”",
              "5",
              "5",
              "1 Attack, plus 1 if the unit has a Hold Token. Direct Fire, Sunder (1), Braced Shot"
            ],
            "Skrams": [
              "2",
              "5",
              "5",
              "1 Attack, cannot be used on Charge. Thrusting Blade"
            ]
          }
        },
        {
          "id": "kaq-lengs-retinue",
          "name": "Ka Ləngs Retinue",
          "type": "Chariot",
          "desc": "command drum chariot",
          "move": 9,
          "training": 8,
          "points": 136,
          "comps": [
            [
              1,
              1
            ]
          ],
          "crew": {
            "driver": 1,
            "crew": 2,
            "horses": 4
          },
          "equip": [
            "Kwəng",
            "Krak",
            "Horses"
          ],
          "gear": [
            "Skrams"
          ],
          "body": "Kəj",
          "shield": null,
          "armors": {
            "Kəj": {
              "v": 1,
              "shoot": 1,
              "text": "+1 Armor against Shooting attacks"
            }
          },
          "opts": [
            {
              "label": "Crew weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Kwəng bow",
                  "w": [
                    "Kwəng",
                    "Krak",
                    "Horses"
                  ],
                  "c": 0
                },
                {
                  "name": "Na crossbow",
                  "w": [
                    "Na",
                    "Krak",
                    "Horses"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Commander",
                  56
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Army Standard Bearer",
                  40
                ]
              ]
            }
          ],
          "rules": [
            "Tactician"
          ],
          "custom": {
            "Drums and Gongs": "Your army may include up to 2 Army Musicians, each in a different Rang Trung Retinue or Ka Ləngs Retinue. If it includes two, each affects only friendly units within 18” of it, and only one of them adds +1 to your Initiative rolls."
          },
          "weapons": {
            "Kwəng": [
              "20”",
              "6",
              "4",
              "1 Attack, plus 1 if the unit has a Hold Token. Direct Fire"
            ],
            "Krak": [
              "7",
              "6",
              "6",
              "1 Attack. Hooking"
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "4 Attacks, can only use on Charge. May be used in conjunction with the Krak"
            ],
            "Na": [
              "20”",
              "6",
              "5",
              "1 Attack, plus 1 if the unit has a Hold Token. Direct Fire, Sunder (1), Braced Shot"
            ],
            "Skrams": [
              "2",
              "6",
              "5",
              "1 Attack, cannot be used on Charge. Thrusting Blade"
            ]
          }
        }
      ]
    },
    {
      "id": "mauryan",
      "name": "Mauryan Empire",
      "units": [
        {
          "id": "dhanvin",
          "name": "Dhanvin",
          "type": "Warrior",
          "desc": "longbow archers",
          "move": 6,
          "training": 5,
          "points": 24,
          "comps": [
            [
              4,
              4
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Dhanus"
          ],
          "gear": [
            "Khaḍga"
          ],
          "body": null,
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Bowmaster",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  8
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Footed Bow": "While this unit has a Hold Action Token, its Dhanus gains +1 Strength. This does not apply while the unit is in a Marsh."
          },
          "weapons": {
            "Dhanus": [
              "28”",
              "5",
              "4",
              "Direct Fire, Unwieldy (1)"
            ],
            "Khaḍga": [
              "6",
              "4",
              "5",
              "Cleaving Blade (3)"
            ]
          }
        },
        {
          "id": "carmin",
          "name": "Carmin",
          "type": "Warrior",
          "desc": "shield-bearing javelinmen",
          "move": 6,
          "training": 5,
          "points": 16,
          "comps": [
            [
              4,
              5
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Tomara"
          ],
          "gear": [
            "Asi"
          ],
          "body": null,
          "shield": "Carman",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Tomara javelins",
                  "w": [
                    "Tomara"
                  ],
                  "c": 0
                },
                {
                  "name": "Kunta spear",
                  "w": [
                    "Kunta"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Rear Captain",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "armors": {
            "Carman": {
              "v": 1,
              "shoot": 1,
              "holdShoot": 1,
              "text": "+1 Armor against Shooting attacks, or +2 while the unit has a Hold Action Token"
            }
          },
          "weapons": {
            "Tomara": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Kunta": [
              "8",
              "5",
              "6",
              "Reach (1)"
            ],
            "Asi": [
              "4",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "maula-retinue",
          "name": "Maula Retinue",
          "type": "Warrior",
          "desc": "hereditary royal troops",
          "move": 5,
          "training": 7,
          "points": 14,
          "comps": [
            [
              2,
              5
            ]
          ],
          "equip": [
            "Khaḍga"
          ],
          "gear": [],
          "body": "Light Armor",
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Khaḍga two-handed sword",
                  "w": [
                    "Khaḍga"
                  ],
                  "c": 0
                },
                {
                  "name": "Kunta spear and Carman hide shield",
                  "w": [
                    "Kunta"
                  ],
                  "shield": "Carman",
                  "c": 1
                }
              ]
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lead Captain",
                  9
                ],
                [
                  "Lord",
                  23
                ]
              ]
            },
            {
              "req": true,
              "one": [
                [
                  "Commander",
                  56
                ],
                [
                  "Army Musician",
                  80
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Hastyadhyakṣa": "This unit may Rally friendly Elephant units as if it were an Elephant unit. While it includes a Commander, it may Rally them within 18” instead of 12”."
          },
          "armors": {
            "Carman": {
              "v": 1,
              "shoot": 1,
              "holdShoot": 1,
              "text": "+1 Armor against Shooting attacks, or +2 while the unit has a Hold Action Token"
            }
          },
          "weapons": {
            "Khaḍga": [
              "6",
              "5",
              "5",
              "Cleaving Blade (3)"
            ],
            "Kunta": [
              "8",
              "6",
              "6",
              "Reach (1)"
            ]
          }
        },
        {
          "id": "sreni",
          "name": "Śreṇībala",
          "type": "Light Warrior",
          "desc": "guild militia",
          "move": 7,
          "training": 5,
          "points": 12,
          "comps": [
            [
              4,
              4
            ],
            [
              2,
              6
            ]
          ],
          "equip": [
            "Śakti"
          ],
          "gear": [
            "Asi"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Śakti spear",
                  "w": [
                    "Śakti"
                  ],
                  "c": 0
                },
                {
                  "name": "Paraśu axe",
                  "w": [
                    "Paraśu"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  5
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  8
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Guild Bonds": "+1 to Break Tests while within 6” of another friendly Śreṇībala unit."
          },
          "weapons": {
            "Śakti": [
              "7",
              "5",
              "5",
              ""
            ],
            "Paraśu": [
              "3",
              "4",
              "5",
              "Cleaving Blade (4)"
            ],
            "Asi": [
              "4",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "atavika",
          "name": "Āṭavika",
          "type": "Skirmishing Warrior",
          "desc": "forest tribesmen",
          "move": 7,
          "training": 4,
          "points": 22,
          "range": [
            6,
            12
          ],
          "equip": [
            "Cāpa"
          ],
          "gear": [
            "Kṣurikā"
          ],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Cāpa bow",
                  "w": [
                    "Cāpa"
                  ],
                  "c": 0
                },
                {
                  "name": "Prāsa darts",
                  "w": [
                    "Prāsa"
                  ],
                  "c": -3
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Ranger Captain",
                  7
                ],
                [
                  "Tribal Leader",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Birdmaster",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Levy",
            "Ambush",
            "Surefooted (Marsh, Woodland)"
          ],
          "custom": {
            "Fickle": "This unit cannot Rally itself unless it includes a Ranger Captain or Tribal Leader. Other units cannot Rally it unless the Rallying unit includes a Ranger Captain or Tribal Leader."
          },
          "weapons": {
            "Cāpa": [
              "24”",
              "4",
              "4",
              "Direct Fire"
            ],
            "Prāsa": [
              "8”",
              "5",
              "5",
              "Throwing Weapon"
            ],
            "Kṣurikā": [
              "1",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "asvaroha",
          "name": "Aśvāroha",
          "type": "Light Cavalry",
          "desc": "javelin horsemen",
          "move": 12,
          "training": 5,
          "points": 23,
          "comps": [
            [
              2,
              4
            ],
            [
              2,
              3
            ]
          ],
          "equip": [
            "Tomara"
          ],
          "gear": [
            "Asi"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Feign Charge"
          ],
          "custom": {
            "Kāmboja Horses": "+1 Move while this unit Runs or makes a Feign Charge, including the Feign Charge’s move away."
          },
          "weapons": {
            "Tomara": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Asi": [
              "4",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "ratha",
          "name": "Ratha",
          "type": "Chariot",
          "desc": "heavy chariots",
          "move": 8,
          "training": 5,
          "points": 130,
          "comps": [
            [
              1,
              3
            ],
            [
              1,
              2
            ]
          ],
          "crew": {
            "driver": 2,
            "crew": 4,
            "horses": 4
          },
          "equip": [
            "Dhanus",
            "Prāsa",
            "Horses"
          ],
          "gear": [
            "Kṣurikā"
          ],
          "body": null,
          "shield": "Carman",
          "shieldBearer": 2,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Standard Bearer",
                  20
                ]
              ]
            }
          ],
          "rules": [
            "Shield Bearer"
          ],
          "custom": {
            "Kāmboja Horses": "+1 Move while this unit Runs or makes a Feign Charge, including the Feign Charge’s move away."
          },
          "armors": {
            "Carman": {
              "v": 1,
              "shoot": 1,
              "holdShoot": 1,
              "text": "+1 Armor against Shooting attacks, or +2 while the unit has a Hold Action Token"
            }
          },
          "weapons": {
            "Dhanus": [
              "28”",
              "5",
              "4",
              "2 Attacks. Direct Fire"
            ],
            "Prāsa": [
              "8”",
              "5",
              "5",
              "3 Attacks, can only be used with a Hold Action Token. Throwing Weapon"
            ],
            "Horses": [
              "3",
              "5",
              "5",
              "4 Attacks, can only use on Charge"
            ],
            "Kṣurikā": [
              "1",
              "6",
              "5",
              "1 Attack, cannot be used on Charge"
            ]
          },
          "driverEquip": [
            "Prāsa"
          ]
        },
        {
          "id": "hastin",
          "name": "Hastin",
          "type": "Elephant",
          "desc": "war elephants",
          "move": 8,
          "training": 6,
          "points": 153,
          "comps": [
            [
              1,
              2
            ]
          ],
          "crew": {
            "mahout": 1,
            "crew": 1
          },
          "equip": [
            "Cāpa",
            "Elephant"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "1 Additional Crewman",
              "kind": "add",
              "crewPlus": 1,
              "c": 13
            },
            {
              "label": "Crew weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Cāpa bow",
                  "w": [
                    "Cāpa",
                    "Elephant"
                  ],
                  "c": 0
                },
                {
                  "name": "Kunta spear",
                  "w": [
                    "Kunta",
                    "Elephant"
                  ],
                  "c": 7
                },
                {
                  "name": "Tomara javelins",
                  "w": [
                    "Tomara",
                    "Elephant"
                  ],
                  "c": 11
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Musician",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Terrify Non-Elephant"
          ],
          "weapons": {
            "Cāpa": [
              "24”",
              "6",
              "4",
              "1 attack per Crewman, plus 1. Direct Fire"
            ],
            "Elephant": [
              "10",
              "5",
              "8",
              "1 attack. 2 extra attacks on Charge. Sunder (1)"
            ],
            "Kunta": [
              "5",
              "6",
              "6",
              "1 attack per Crewman"
            ],
            "Tomara": [
              "4 / 8”",
              "6",
              "6",
              "1 attack per Crewman, plus 1 if Shooting. Throwing Weapon"
            ]
          }
        },
        {
          "id": "rajahastin-retinue",
          "name": "Rājahastin Retinue",
          "type": "Elephant",
          "desc": "the king’s elephant",
          "move": 7,
          "training": 8,
          "points": 165,
          "comps": [
            [
              1,
              1
            ]
          ],
          "crew": {
            "mahout": 1,
            "crew": 2
          },
          "equip": [
            "Cāpa",
            "Elephant"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Crew weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Cāpa bow",
                  "w": [
                    "Cāpa",
                    "Elephant"
                  ],
                  "c": 0
                },
                {
                  "name": "Kunta spear",
                  "w": [
                    "Kunta",
                    "Elephant"
                  ],
                  "c": 7
                },
                {
                  "name": "Tomara javelins",
                  "w": [
                    "Tomara",
                    "Elephant"
                  ],
                  "c": 11
                }
              ]
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lord and Army Standard Bearer",
                  47,
                  [
                    [
                      "Lord",
                      20
                    ],
                    [
                      "Army Standard Bearer",
                      27
                    ]
                  ]
                ],
                [
                  "Commander and Standard Bearer",
                  54,
                  [
                    [
                      "Commander",
                      43
                    ],
                    [
                      "Standard Bearer",
                      11
                    ]
                  ]
                ]
              ]
            }
          ],
          "rules": [
            "Terrify Non-Elephant"
          ],
          "custom": {
            "Hastyadhyakṣa": "This unit may Rally friendly Elephant units as if it were an Elephant unit. While it includes a Commander, it may Rally them within 18” instead of 12”. This unit may Rally itself, which other Elephant units cannot."
          },
          "weapons": {
            "Cāpa": [
              "24”",
              "7",
              "4",
              "1 attack per Crewman, plus 1. Direct Fire"
            ],
            "Elephant": [
              "10",
              "5",
              "8",
              "1 attack. 2 extra attacks on Charge. Sunder (1)"
            ],
            "Kunta": [
              "5",
              "7",
              "6",
              "1 attack per Crewman"
            ],
            "Tomara": [
              "4 / 8”",
              "7",
              "6",
              "1 attack per Crewman, plus 1 if Shooting. Throwing Weapon"
            ]
          }
        }
      ]
    },
    {
      "id": "carthage",
      "name": "Hannibal’s Forces",
      "paymasters": {
        "name": "Mḥšbm",
        "pool": [
          "balearic-slingers",
          "iberian-shock-troops",
          "galatian-warriors",
          "numidian-javelineers",
          "greek-hoplites"
        ],
        "drop": "Commander",
        "keep": "Army Standard Bearer"
      },
      "units": [
        {
          "id": "lbym",
          "name": "Lbym",
          "type": "Warrior",
          "desc": "Libyan spearmen",
          "move": 6,
          "training": 6,
          "points": 19,
          "comps": [
            [
              4,
              5
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Rmḥ"
          ],
          "gear": [
            "Mʾklt"
          ],
          "body": null,
          "shield": "Heavy Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Rmḥ spear",
                  "w": [
                    "Rmḥ"
                  ],
                  "c": 0
                },
                {
                  "name": "Pīlum, Gladius Hispāniēnsis sword and Light Armor",
                  "w": [
                    "Pīlum",
                    "Gladius Hispāniēnsis"
                  ],
                  "body": "Light Armor",
                  "dropRules": [
                    "Phalanx"
                  ],
                  "c": 1
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  8
                ]
              ]
            }
          ],
          "rules": [
            "Phalanx"
          ],
          "custom": {
            "Spoils of Trasimene": "A unit that replaces its Rmḥ with the Pīlum, Gladius Hispāniēnsis and Light Armor loses Phalanx."
          },
          "weapons": {
            "Rmḥ": [
              "10",
              "5",
              "6",
              "Reach (1), Unwieldy (1)"
            ],
            "Pīlum": [
              "6”",
              "5",
              "6",
              "Throwing Weapon, Sunder (2)"
            ],
            "Gladius Hispāniēnsis": [
              "4",
              "5",
              "6",
              "Thrusting Blade"
            ],
            "Mʾklt": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "am-qrthdst",
          "name": "ʿm Qrtḥdšt",
          "type": "Warrior",
          "desc": "citizen militia",
          "move": 6,
          "training": 5,
          "points": 16,
          "comps": [
            [
              4,
              6
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Rmḥ"
          ],
          "gear": [],
          "body": "Light Armor",
          "shield": "Heavy Shield",
          "opts": [
            {
              "label": "Medium Armor",
              "kind": "add",
              "body": "Medium Armor",
              "c": 3
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Rear Captain",
                  7
                ]
              ]
            }
          ],
          "rules": [
            "Phalanx",
            "Levy"
          ],
          "weapons": {
            "Rmḥ": [
              "10",
              "4",
              "6",
              "Reach (1), Unwieldy (1)"
            ]
          }
        },
        {
          "id": "mhnt-qdst-retinue",
          "name": "Mḥnt Qdšt Retinue",
          "type": "Warrior",
          "desc": "the Sacred Band",
          "move": 5,
          "training": 8,
          "points": 33,
          "comps": [
            [
              2,
              4
            ]
          ],
          "equip": [
            "Rmḥ"
          ],
          "gear": [
            "Ḥrb"
          ],
          "body": "Medium Armor",
          "shield": "Heavy Shield",
          "opts": [],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ]
            },
            {
              "req": true,
              "one": [
                [
                  "Commander",
                  56
                ],
                [
                  "Army Standard Bearer",
                  40
                ]
              ]
            }
          ],
          "rules": [
            "Phalanx",
            "Disciplined",
            "Noble"
          ],
          "custom": {
            "Crimisus": "While this unit is in Difficult Terrain, it suffers -1 Move and -1 Armor, and it cannot take the Hold action.",
            "Mḥšbm": "While this unit includes your Army Standard Bearer, your army may include 1 unit from the Supplemental Mercenaries list, chosen from Balearic Slingers, Iberian Shock Troops, Galatian Warriors, Numidian Javelineers and Greek Hoplites; it keeps the Mercenary rule. While it includes your Commander, your army may include 1 unit from the same list, and either that unit or 1 unit from this army list loses the Mercenary rule."
          },
          "weapons": {
            "Rmḥ": [
              "10",
              "6",
              "6",
              "Reach (1), Unwieldy (1)"
            ],
            "Ḥrb": [
              "3",
              "6",
              "6",
              ""
            ]
          }
        },
        {
          "id": "campani",
          "name": "Campānī",
          "type": "Warrior",
          "desc": "Campanian mercenary infantry",
          "move": 6,
          "training": 6,
          "points": 19,
          "comps": [
            [
              4,
              4
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Saunion"
          ],
          "gear": [
            "Ensis"
          ],
          "body": "Light Armor",
          "shield": "Heavy Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  8
                ]
              ]
            }
          ],
          "rules": [
            "Mercenary"
          ],
          "custom": {
            "Sons of Mars": "+1 to Break Tests. This unit cannot be Rallied by units with the Noble special rule."
          },
          "weapons": {
            "Saunion": [
              "6”",
              "5",
              "6",
              "Throwing Weapon, Sunder (1)"
            ],
            "Ensis": [
              "4",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "caetrati",
          "name": "Caetrātī",
          "type": "Light Warrior",
          "desc": "Iberian light infantry",
          "move": 7,
          "training": 5,
          "points": 17,
          "comps": [
            [
              4,
              4
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Soliferreum"
          ],
          "gear": [
            "Machaera Hispāna"
          ],
          "body": null,
          "shield": "Buckler",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Tribal Leader",
                  11
                ],
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Mercenary",
            "Surefooted (Stony Plain)"
          ],
          "custom": {
            "Concursatio": "After this unit makes a Shooting attack with its Soliferreum, it may move up to 2” directly away from the target. It cannot do so while Locked in Combat."
          },
          "weapons": {
            "Soliferreum": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon, Sunder (1)"
            ],
            "Machaera Hispāna": [
              "4",
              "4",
              "5",
              "Cleaving Blade (3)"
            ]
          }
        },
        {
          "id": "ligures",
          "name": "Ligurēs",
          "type": "Light Warrior",
          "desc": "Ligurian hill tribesmen",
          "move": 7,
          "training": 5,
          "points": 22,
          "comps": [
            [
              4,
              4
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Iaculum"
          ],
          "gear": [
            "Ensis"
          ],
          "body": null,
          "shield": "Heavy Shield",
          "ignoreShieldMove": true,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Tribal Leader",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Mercenary",
            "Surefooted (Stony Plain, Woodland)"
          ],
          "custom": {
            "Hill-Bred": "This unit ignores the Move penalty of its Heavy Shield."
          },
          "weapons": {
            "Iaculum": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Ensis": [
              "4",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "equites-galli",
          "name": "Equitēs Gallī",
          "type": "Cavalry",
          "desc": "Gallic noble cavalry",
          "move": 12,
          "training": 6,
          "points": 32,
          "comps": [
            [
              2,
              4
            ],
            [
              1,
              6
            ]
          ],
          "equip": [
            "Hasta"
          ],
          "gear": [
            "Gladius Gallicus"
          ],
          "body": "Medium Armor",
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  19
                ]
              ]
            }
          ],
          "rules": [
            "Mercenary"
          ],
          "custom": {
            "Hammer of Cannae": "While this unit has a Charge Action Token, it gains +1 Strength with its melee weapons against an enemy unit that was already Locked in Combat when this unit declared its Charge."
          },
          "weapons": {
            "Hasta": [
              "8",
              "5",
              "6",
              ""
            ],
            "Gladius Gallicus": [
              "5",
              "5",
              "5",
              "Cleaving Blade (2)"
            ]
          }
        },
        {
          "id": "prsm-hrb-retinue",
          "name": "Pršm hRb Retinue",
          "type": "Cavalry",
          "desc": "the general’s mounted staff",
          "move": 10,
          "training": 8,
          "points": 25,
          "comps": [
            [
              1,
              4
            ]
          ],
          "equip": [
            "Rmḥ"
          ],
          "gear": [
            "Ḥrb"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Ḥrb sword",
                  "w": [
                    "Rmḥ"
                  ],
                  "gear": [
                    "Ḥrb"
                  ],
                  "c": 0
                },
                {
                  "name": "Machaera Hispāna sword and Soliferreum javelins",
                  "w": [
                    "Rmḥ",
                    "Soliferreum"
                  ],
                  "gear": [
                    "Machaera Hispāna"
                  ],
                  "c": 1
                },
                {
                  "name": "Gladius Gallicus sword and Medium Armor",
                  "w": [
                    "Rmḥ"
                  ],
                  "gear": [
                    "Gladius Gallicus"
                  ],
                  "body": "Medium Armor",
                  "c": 3
                }
              ]
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lead Captain",
                  16
                ]
              ]
            },
            {
              "req": true,
              "one": [
                [
                  "Commander",
                  56
                ],
                [
                  "Army Standard Bearer",
                  40
                ]
              ]
            }
          ],
          "rules": [
            "Noble"
          ],
          "custom": {
            "Mḥšbm": "While this unit includes your Army Standard Bearer, your army may include 1 unit from the Supplemental Mercenaries list, chosen from Balearic Slingers, Iberian Shock Troops, Galatian Warriors, Numidian Javelineers and Greek Hoplites; it keeps the Mercenary rule. While it includes your Commander, your army may include 1 unit from the same list, and either that unit or 1 unit from this army list loses the Mercenary rule."
          },
          "weapons": {
            "Rmḥ": [
              "10",
              "6",
              "6",
              ""
            ],
            "Soliferreum": [
              "6 / 8”",
              "6",
              "6",
              "Throwing Weapon, Sunder (1)"
            ],
            "Machaera Hispāna": [
              "4",
              "5",
              "5",
              "Cleaving Blade (3)"
            ],
            "Gladius Gallicus": [
              "5",
              "6",
              "5",
              "Cleaving Blade (2)"
            ],
            "Ḥrb": [
              "3",
              "6",
              "6",
              ""
            ]
          }
        },
        {
          "id": "equites-campani",
          "name": "Equitēs Campānī",
          "type": "Cavalry",
          "desc": "Campanian mercenary cavalry",
          "move": 12,
          "training": 6,
          "points": 30,
          "comps": [
            [
              2,
              4
            ],
            [
              1,
              6
            ]
          ],
          "equip": [
            "Iaculum"
          ],
          "gear": [
            "Ensis"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [
            {
              "label": "Hasta spear",
              "kind": "add",
              "w": [
                "Hasta"
              ],
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Mercenary"
          ],
          "custom": {
            "Sons of Mars": "+1 to Break Tests. This unit cannot be Rallied by units with the Noble special rule.",
            "Javelins then Steel": "When this unit takes the Charge action, it may first make a Shooting attack with its Iaculum against the unit it intends to charge, at -1 Accuracy."
          },
          "weapons": {
            "Iaculum": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Hasta": [
              "8",
              "5",
              "6",
              ""
            ],
            "Ensis": [
              "4",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "equites-hispani",
          "name": "Equitēs Hispānī",
          "type": "Light Cavalry",
          "desc": "Iberian light horse",
          "move": 12,
          "training": 6,
          "points": 24,
          "comps": [
            [
              2,
              4
            ],
            [
              2,
              3
            ]
          ],
          "equip": [
            "Soliferreum"
          ],
          "gear": [
            "Machaera Hispāna"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Light Armor",
              "kind": "add",
              "body": "Light Armor",
              "c": 3
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ],
                [
                  "Tribal Leader",
                  19
                ]
              ]
            }
          ],
          "rules": [
            "Mercenary",
            "Feign Charge",
            "Surefooted (Stony Plain)"
          ],
          "weapons": {
            "Soliferreum": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon, Sunder (1)"
            ],
            "Machaera Hispāna": [
              "4",
              "4",
              "5",
              "Cleaving Blade (3)"
            ]
          }
        },
        {
          "id": "plm",
          "name": "Plm",
          "type": "Elephant",
          "desc": "African forest elephants",
          "move": 8,
          "training": 6,
          "points": 112,
          "comps": [
            [
              1,
              2
            ],
            [
              1,
              3
            ]
          ],
          "crew": {
            "mahout": 1,
            "crew": 0
          },
          "elephantUS": 9,
          "equip": [
            "Elephant"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "1 Javelin Crewman with Kdn javelins",
              "kind": "add",
              "crewPlus": 1,
              "w": [
                "Kdn"
              ],
              "c": 16
            }
          ],
          "chars": [],
          "rules": [
            "Terrify Non-Elephant"
          ],
          "custom": {
            "Smaller Breed": "Each Elephant counts as 9 Unit Strength instead of 12.",
            "Mallet and Chisel": "When this unit reaches Half Strength and would gain Stampede and Suicidal, you may instead remove the whole unit. It counts as destroyed."
          },
          "weapons": {
            "Elephant": [
              "9",
              "5",
              "7",
              "1 attack. 2 extra attacks on Charge. Sunder (1)"
            ],
            "Kdn": [
              "4 / 8”",
              "6",
              "6",
              "1 attack per Crewman, plus 1 if Shooting. Throwing Weapon"
            ]
          }
        }
      ]
    },
    {
      "id": "barbarians",
      "name": "European Barbarians",
      "units": [
        {
          "id": "korioi",
          "name": "Korioi",
          "type": "Warrior",
          "desc": "Gallic warband",
          "move": 6,
          "training": 5,
          "points": 13,
          "comps": [
            [
              4,
              6
            ],
            [
              3,
              6
            ]
          ],
          "equip": [
            "Gaison"
          ],
          "gear": [],
          "body": null,
          "shield": "Heavy Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Gaison spear",
                  "w": [
                    "Gaison"
                  ],
                  "c": 0
                },
                {
                  "name": "Kladios long sword",
                  "w": [
                    "Kladios"
                  ],
                  "c": 1
                }
              ]
            },
            {
              "label": "Matara javelins",
              "kind": "add",
              "w": [
                "Matara"
              ],
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  9
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Frenzy"
          ],
          "custom": {
            "Tribe": "Celtic.",
            "Furor": "Starts the battle with a face-up Furor token, giving +1 Strength with melee weapons. If the unit Charges (a failed Charge still counts), it keeps the bonus for that round's Combat, then flips the token at the end of the Combat Phase: -1 Training for the rest of the battle. If it is Charged while the token is face-up, remove the token, with no bonus and no penalty. A unit that falls back from a Charge with its Skirmish Captain keeps its token, and a Feign Charge or Feign Retreat does not remove it."
          },
          "weapons": {
            "Gaison": [
              "8",
              "5",
              "6",
              ""
            ],
            "Kladios": [
              "5",
              "5",
              "5",
              "Cleaving Blade (2)"
            ],
            "Matara": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ]
          }
        },
        {
          "id": "ambaktoi-retinue",
          "name": "Ambaktoi Retinue",
          "type": "Warrior",
          "desc": "Gallic noble retainers",
          "move": 5,
          "training": 7,
          "points": 21,
          "comps": [
            [
              1,
              6
            ]
          ],
          "equip": [
            "Kladios"
          ],
          "gear": [],
          "body": "Medium Armor",
          "shield": "Heavy Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Kladios long sword",
                  "w": [
                    "Kladios"
                  ],
                  "c": 0
                },
                {
                  "name": "Gaison spear",
                  "w": [
                    "Gaison"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Matara javelins",
              "kind": "add",
              "w": [
                "Matara"
              ],
              "c": 1
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lord",
                  23
                ],
                [
                  "Commander",
                  56
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Army Standard Bearer",
                  36
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Tribe": "Celtic.",
            "Furor": "Starts the battle with a face-up Furor token, giving +1 Strength with melee weapons. If the unit Charges (a failed Charge still counts), it keeps the bonus for that round's Combat, then flips the token at the end of the Combat Phase: -1 Training for the rest of the battle. If it is Charged while the token is face-up, remove the token, with no bonus and no penalty. A unit that falls back from a Charge with its Skirmish Captain keeps its token, and a Feign Charge or Feign Retreat does not remove it."
          },
          "weapons": {
            "Kladios": [
              "5",
              "6",
              "5",
              "Cleaving Blade (2)"
            ],
            "Gaison": [
              "8",
              "6",
              "6",
              ""
            ],
            "Matara": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ]
          }
        },
        {
          "id": "harjoz",
          "name": "Harjōz",
          "type": "Warrior",
          "desc": "Germanic warband",
          "move": 7,
          "training": 5,
          "points": 12,
          "comps": [
            [
              5,
              4
            ],
            [
              4,
              4
            ]
          ],
          "equip": [
            "Framea"
          ],
          "gear": [],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Light Armor",
              "kind": "add",
              "body": "Light Armor",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  9
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  7
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Tribe": "Germanic.",
            "Furor": "Starts the battle with a face-up Furor token, giving +1 Strength with melee weapons. If the unit Charges (a failed Charge still counts), it keeps the bonus for that round's Combat, then flips the token at the end of the Combat Phase: -1 Training for the rest of the battle. If it is Charged while the token is face-up, remove the token, with no bonus and no penalty. A unit that falls back from a Charge with its Skirmish Captain keeps its token, and a Feign Charge or Feign Retreat does not remove it.",
            "Cuneus": "When this unit Charges while its Furor token is face-up, its Collision Hits are resolved at +1 Strength."
          },
          "weapons": {
            "Framea": [
              "8 / 6”",
              "5",
              "6",
              "Throwing Weapon"
            ]
          }
        },
        {
          "id": "gasinthoz-retinue",
          "name": "Gasinþōz Retinue",
          "type": "Warrior",
          "desc": "a chieftain's sworn companions",
          "move": 6,
          "training": 7,
          "points": 21,
          "comps": [
            [
              1,
              5
            ]
          ],
          "equip": [
            "Framea"
          ],
          "gear": [
            "Kladios"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [
            {
              "label": "Medium Armor",
              "kind": "add",
              "body": "Medium Armor",
              "c": 3
            }
          ],
          "chars": [
            {
              "req": true,
              "one": [
                [
                  "Lord",
                  23
                ],
                [
                  "Commander",
                  56
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Army Standard Bearer",
                  36
                ]
              ]
            }
          ],
          "rules": [
            "Disciplined",
            "Frenzy"
          ],
          "custom": {
            "Tribe": "Germanic.",
            "Furor": "Starts the battle with a face-up Furor token, giving +1 Strength with melee weapons. If the unit Charges (a failed Charge still counts), it keeps the bonus for that round's Combat, then flips the token at the end of the Combat Phase: -1 Training for the rest of the battle. If it is Charged while the token is face-up, remove the token, with no bonus and no penalty. A unit that falls back from a Charge with its Skirmish Captain keeps its token, and a Feign Charge or Feign Retreat does not remove it.",
            "Sworn Companions": "If this unit is destroyed or leaves the battlefield while it has a Flee token, you lose additional Army Morale equal to its full Contribution."
          },
          "weapons": {
            "Framea": [
              "8 / 6”",
              "6",
              "6",
              "Throwing Weapon"
            ],
            "Kladios": [
              "5",
              "6",
              "5",
              "Cleaving Blade (2)"
            ]
          }
        },
        {
          "id": "agrestes",
          "name": "Agrestēs",
          "type": "Warrior",
          "desc": "tribal levy",
          "move": 6,
          "training": 4,
          "points": 7,
          "comps": [
            [
              5,
              6
            ],
            [
              3,
              6
            ]
          ],
          "equip": [
            "Fustis"
          ],
          "gear": [],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Fustis club",
                  "w": [
                    "Fustis"
                  ],
                  "c": 0
                },
                {
                  "name": "Gaison spear",
                  "w": [
                    "Gaison"
                  ],
                  "c": 1
                },
                {
                  "name": "Framea throwing spear",
                  "w": [
                    "Framea"
                  ],
                  "c": 3
                }
              ]
            },
            {
              "label": "Matara javelins",
              "kind": "add",
              "w": [
                "Matara"
              ],
              "c": 1,
              "ifWeapon": "Fustis"
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  8
                ]
              ]
            }
          ],
          "rules": [
            "Levy"
          ],
          "custom": {
            "Tribe": "None (counts as neither Celtic nor Germanic)."
          },
          "weapons": {
            "Fustis": [
              "4",
              "4",
              "4",
              "Sunder (1)"
            ],
            "Gaison": [
              "8",
              "4",
              "6",
              ""
            ],
            "Framea": [
              "8 / 6”",
              "4",
              "6",
              "Throwing Weapon"
            ],
            "Matara": [
              "6 / 8”",
              "4",
              "6",
              "Throwing Weapon"
            ]
          }
        },
        {
          "id": "centeni",
          "name": "Centeni",
          "type": "Light Warrior",
          "desc": "Germanic foot runners",
          "move": 7,
          "training": 6,
          "points": 13,
          "comps": [
            [
              2,
              6
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Framea"
          ],
          "gear": [],
          "body": null,
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  11
                ],
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Surefooted (Woodland)"
          ],
          "custom": {
            "Tribe": "Germanic.",
            "Furor": "Starts the battle with a face-up Furor token, giving +1 Strength with melee weapons. If the unit Charges (a failed Charge still counts), it keeps the bonus for that round's Combat, then flips the token at the end of the Combat Phase: -1 Training for the rest of the battle. If it is Charged while the token is face-up, remove the token, with no bonus and no penalty. A unit that falls back from a Charge with its Skirmish Captain keeps its token, and a Feign Charge or Feign Retreat does not remove it.",
            "Horse Runners": "If this unit starts its activation within 2” of a friendly Germanic Cavalry, Light Cavalry or Skirmishing Cavalry unit, it gains +1 Move. It gains +1 Accuracy in Melee against enemy units that are also Locked in Combat with a friendly Germanic Cavalry, Light Cavalry or Skirmishing Cavalry unit."
          },
          "weapons": {
            "Framea": [
              "8 / 6”",
              "5",
              "6",
              "Throwing Weapon"
            ]
          }
        },
        {
          "id": "gaisatoi",
          "name": "Gaisatoi",
          "type": "Light Warrior",
          "desc": "the Gaesatae",
          "move": 7,
          "training": 6,
          "points": 17,
          "comps": [
            [
              3,
              5
            ],
            [
              2,
              5
            ]
          ],
          "equip": [
            "Kladios",
            "Matara"
          ],
          "gear": [],
          "body": null,
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  8
                ]
              ]
            }
          ],
          "rules": [
            "Frenzy",
            "Terrify Warriors"
          ],
          "custom": {
            "Tribe": "Celtic.",
            "Furor": "Starts the battle with a face-up Furor token, giving +1 Strength with melee weapons. If the unit Charges (a failed Charge still counts), it keeps the bonus for that round's Combat, then flips the token at the end of the Combat Phase: -1 Training for the rest of the battle. If it is Charged while the token is face-up, remove the token, with no bonus and no penalty. A unit that falls back from a Charge with its Skirmish Captain keeps its token, and a Feign Charge or Feign Retreat does not remove it.",
            "Naked Fury": "This unit cannot take the Hold action."
          },
          "weapons": {
            "Kladios": [
              "5",
              "5",
              "5",
              "Cleaving Blade (2)"
            ],
            "Matara": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ]
          }
        },
        {
          "id": "gaisarioi",
          "name": "Gaisarioi",
          "type": "Skirmishing Warrior",
          "desc": "Gallic skirmishers",
          "move": 7,
          "training": 5,
          "points": 16,
          "range": [
            6,
            12
          ],
          "equip": [
            "Matara"
          ],
          "gear": [
            "Kladiolos"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Matara javelins",
                  "w": [
                    "Matara"
                  ],
                  "c": 0
                },
                {
                  "name": "Taballa sling",
                  "w": [
                    "Taballa"
                  ],
                  "c": 4
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  9
                ],
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Tribe": "Celtic.",
            "Furor": "Starts the battle with a face-up Furor token, giving +1 Strength with melee weapons. If the unit Charges (a failed Charge still counts), it keeps the bonus for that round's Combat, then flips the token at the end of the Combat Phase: -1 Training for the rest of the battle. If it is Charged while the token is face-up, remove the token, with no bonus and no penalty. A unit that falls back from a Charge with its Skirmish Captain keeps its token, and a Feign Charge or Feign Retreat does not remove it."
          },
          "weapons": {
            "Matara": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Taballa": [
              "28”",
              "5",
              "4",
              "Wide Attack"
            ],
            "Kladiolos": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "pritani",
          "name": "Pritanī",
          "type": "Skirmishing Warrior",
          "desc": "British warriors",
          "move": 7,
          "training": 5,
          "points": 16,
          "range": [
            12,
            20
          ],
          "equip": [
            "Kladios",
            "Matara"
          ],
          "gear": [],
          "body": null,
          "shield": "Buckler",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  9
                ],
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  7
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Tribe": "Celtic.",
            "Furor": "Starts the battle with a face-up Furor token, giving +1 Strength with melee weapons. If the unit Charges (a failed Charge still counts), it keeps the bonus for that round's Combat, then flips the token at the end of the Combat Phase: -1 Training for the rest of the battle. If it is Charged while the token is face-up, remove the token, with no bonus and no penalty. A unit that falls back from a Charge with its Skirmish Captain keeps its token, and a Feign Charge or Feign Retreat does not remove it."
          },
          "weapons": {
            "Kladios": [
              "5",
              "5",
              "5",
              "Cleaving Blade (2)"
            ],
            "Matara": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ]
          }
        },
        {
          "id": "jungoz",
          "name": "Jungōz",
          "type": "Skirmishing Warrior",
          "desc": "Germanic youths",
          "move": 7,
          "training": 4,
          "points": 12,
          "range": [
            6,
            12
          ],
          "equip": [
            "Framea"
          ],
          "gear": [],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Gaizaz javelins",
              "kind": "add",
              "w": [
                "Gaizaz"
              ],
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  8
                ],
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Houndmaster",
                  13
                ]
              ]
            }
          ],
          "rules": [
            "Levy",
            "Surefooted (Woodland)"
          ],
          "custom": {
            "Tribe": "Germanic.",
            "Furor": "Starts the battle with a face-up Furor token, giving +1 Strength with melee weapons. If the unit Charges (a failed Charge still counts), it keeps the bonus for that round's Combat, then flips the token at the end of the Combat Phase: -1 Training for the rest of the battle. If it is Charged while the token is face-up, remove the token, with no bonus and no penalty. A unit that falls back from a Charge with its Skirmish Captain keeps its token, and a Feign Charge or Feign Retreat does not remove it."
          },
          "weapons": {
            "Framea": [
              "8 / 6”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Gaizaz": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ]
          }
        },
        {
          "id": "eporedoi",
          "name": "Eporedoi",
          "type": "Cavalry",
          "desc": "Gallic cavalry",
          "move": 12,
          "training": 6,
          "points": 24,
          "comps": [
            [
              2,
              4
            ],
            [
              1,
              6
            ]
          ],
          "equip": [
            "Gaison"
          ],
          "gear": [
            "Kladios"
          ],
          "body": "Light Armor",
          "shield": "Shield",
          "opts": [
            {
              "label": "Medium Armor",
              "kind": "add",
              "body": "Medium Armor",
              "c": 3
            },
            {
              "label": "Matara javelins",
              "kind": "add",
              "w": [
                "Matara"
              ],
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  11
                ],
                [
                  "Lord",
                  21
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Tribe": "Celtic.",
            "Furor": "Starts the battle with a face-up Furor token, giving +1 Strength with melee weapons. If the unit Charges (a failed Charge still counts), it keeps the bonus for that round's Combat, then flips the token at the end of the Combat Phase: -1 Training for the rest of the battle. If it is Charged while the token is face-up, remove the token, with no bonus and no penalty. A unit that falls back from a Charge with its Skirmish Captain keeps its token, and a Feign Charge or Feign Retreat does not remove it."
          },
          "weapons": {
            "Gaison": [
              "8",
              "5",
              "6",
              ""
            ],
            "Matara": [
              "6 / 8”",
              "5",
              "6",
              "Throwing Weapon"
            ],
            "Kladios": [
              "5",
              "5",
              "5",
              "Cleaving Blade (2)"
            ]
          }
        },
        {
          "id": "marhoz",
          "name": "Marhōz",
          "type": "Light Cavalry",
          "desc": "Germanic cavalry",
          "move": 11,
          "training": 6,
          "points": 23,
          "comps": [
            [
              2,
              4
            ],
            [
              1,
              6
            ]
          ],
          "equip": [
            "Framea"
          ],
          "gear": [],
          "body": null,
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Tribal Leader",
                  19
                ],
                [
                  "Lead Captain",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  13
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Tribe": "Germanic.",
            "Furor": "Starts the battle with a face-up Furor token, giving +1 Strength with melee weapons. If the unit Charges (a failed Charge still counts), it keeps the bonus for that round's Combat, then flips the token at the end of the Combat Phase: -1 Training for the rest of the battle. If it is Charged while the token is face-up, remove the token, with no bonus and no penalty. A unit that falls back from a Charge with its Skirmish Captain keeps its token, and a Feign Charge or Feign Retreat does not remove it.",
            "Right Wheel": "The first turn this unit makes in each move costs no Move Allowance, as long as it turns to the right."
          },
          "weapons": {
            "Framea": [
              "8 / 6”",
              "5",
              "6",
              "Throwing Weapon"
            ]
          }
        }
      ]
    },
    {
      "id": "rome",
      "name": "Imperial Rome",
      "units": [
        {
          "id": "legionarius",
          "name": "Lēgiōnāriī",
          "type": "Warrior",
          "desc": "heavy legionary infantry",
          "move": 6,
          "training": 7,
          "points": 26,
          "comps": [
            [
              4,
              4
            ]
          ],
          "equip": [
            "Pīlum"
          ],
          "gear": [
            "Gladius",
            "Pugiō"
          ],
          "body": "Medium Armor",
          "shield": "Heavy Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Rear Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  19
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Testūdō": "When this unit takes the Hold action, it may move half its move and keeps its Hold Action Token. If it does, Shooting attacks against it suffer -2 Accuracy until its next activation. On Hold it may also use its Pīlum in Melee: Length 6, -1 Strength, and loses Sunder (2). Testūdō cannot be used while the unit is within a Marsh.",
            "Iacite Pīla": "When this unit takes the Charge action, it may first make a Shooting attack against the unit it intends to charge at -2 Accuracy."
          },
          "weapons": {
            "Pīlum": [
              "6”",
              "5",
              "6",
              "Throwing Weapon, Sunder (2)"
            ],
            "Gladius": [
              "4",
              "5",
              "6",
              "Thrusting Blade"
            ],
            "Pugiō": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "legionarius-retinue",
          "name": "Lēgiōnāriī Retinue",
          "type": "Warrior",
          "desc": "the legate’s personal legionaries",
          "move": 5,
          "training": 8,
          "points": 30,
          "comps": [
            [
              2,
              3
            ]
          ],
          "equip": [
            "Pīlum"
          ],
          "gear": [
            "Gladius",
            "Pugiō"
          ],
          "body": "Medium Armor",
          "shield": "Heavy Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Houndmaster",
                  17
                ]
              ]
            },
            {
              "one": [
                [
                  "Army Standard Bearer",
                  40
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Commander",
                  56
                ]
              ],
              "req": true
            }
          ],
          "rules": [],
          "custom": {
            "Testūdō": "When this unit takes the Hold action, it may move half its move and keeps its Hold Action Token. If it does, Shooting attacks against it suffer -2 Accuracy until its next activation. On Hold it may also use its Pīlum in Melee: Length 6, -1 Strength, and loses Sunder (2). Testūdō cannot be used while the unit is within a Marsh.",
            "Iacite Pīla": "When this unit takes the Charge action, it may first make a Shooting attack against the unit it intends to charge at -2 Accuracy."
          },
          "weapons": {
            "Pīlum": [
              "6”",
              "6",
              "6",
              "Throwing Weapon, Sunder (2)"
            ],
            "Gladius": [
              "4",
              "6",
              "6",
              "Thrusting Blade"
            ],
            "Pugiō": [
              "1",
              "7",
              "5",
              ""
            ]
          }
        },
        {
          "id": "veteranus",
          "name": "Veterānī",
          "type": "Warrior",
          "desc": "veteran legionaries",
          "move": 6,
          "training": 7,
          "points": 28,
          "comps": [
            [
              4,
              4
            ]
          ],
          "equip": [
            "Pīlum"
          ],
          "gear": [
            "Gladius",
            "Pugiō"
          ],
          "body": "Medium Armor",
          "shield": "Heavy Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Rear Captain",
                  8
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  19
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Testūdō": "When this unit takes the Hold action, it may move half its move and keeps its Hold Action Token. If it does, Shooting attacks against it suffer -2 Accuracy until its next activation. On Hold it may also use its Pīlum in Melee: Length 6, -1 Strength, and loses Sunder (2). Testūdō cannot be used while the unit is within a Marsh.",
            "Iacite Pīla": "When this unit takes the Charge action, it may first make a Shooting attack against the unit it intends to charge at -2 Accuracy."
          },
          "weapons": {
            "Pīlum": [
              "6”",
              "6",
              "6",
              "Throwing Weapon, Sunder (2)"
            ],
            "Gladius": [
              "4",
              "6",
              "6",
              "Thrusting Blade"
            ],
            "Pugiō": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "praetoriani-retinue",
          "name": "Praetōriānī Retinue",
          "type": "Warrior",
          "desc": "the Praetorian Guard",
          "move": 5,
          "training": 8,
          "points": 34,
          "comps": [
            [
              1,
              5
            ]
          ],
          "equip": [
            "Pīlum"
          ],
          "gear": [
            "Gladius",
            "Pugiō"
          ],
          "body": "Medium Armor",
          "shield": "Heavy Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Commander",
                  56
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Houndmaster",
                  17
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Testūdō": "When this unit takes the Hold action, it may move half its move and keeps its Hold Action Token. If it does, Shooting attacks against it suffer -2 Accuracy until its next activation. On Hold it may also use its Pīlum in Melee: Length 6, -1 Strength, and loses Sunder (2). Testūdō cannot be used while the unit is within a Marsh.",
            "Iacite Pīla": "When this unit takes the Charge action, it may first make a Shooting attack against the unit it intends to charge at -2 Accuracy.",
            "Fidēlitās": "While this unit has its Commander, it gains Disciplined. Once per game, its controlling player may have the unit suffer 1 Damage with no save and remove the Commander to recover 1 used Command Card. They also lose the Army Morale the Commander added (three times the unit’s Training); the opponent gains nothing. This may be done whenever a Command card could be played."
          },
          "weapons": {
            "Pīlum": [
              "6”",
              "6",
              "6",
              "Throwing Weapon, Sunder (2)"
            ],
            "Gladius": [
              "4",
              "6",
              "6",
              "Thrusting Blade"
            ],
            "Pugiō": [
              "1",
              "7",
              "5",
              ""
            ]
          }
        },
        {
          "id": "auxilia",
          "name": "Auxilia",
          "type": "Light Warrior",
          "desc": "non-citizen auxiliary infantry",
          "move": 7,
          "training": 5,
          "points": 13,
          "comps": [
            [
              4,
              4
            ],
            [
              3,
              5
            ]
          ],
          "equip": [
            "Hasta"
          ],
          "gear": [],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Hasta spear",
                  "w": [
                    "Hasta"
                  ],
                  "c": 0
                },
                {
                  "name": "Lancea javelins",
                  "w": [
                    "Lancea"
                  ],
                  "c": 0
                },
                {
                  "name": "Spatha sword",
                  "w": [
                    "Spatha"
                  ],
                  "c": 0
                },
                {
                  "name": "Clāva mace",
                  "w": [
                    "Clāva"
                  ],
                  "c": 0
                }
              ]
            },
            {
              "label": "Light Armor",
              "kind": "add",
              "body": "Light Armor",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Houndmaster",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Ranger Captain",
                  7
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Hasta": [
              "8",
              "5",
              "6",
              "Reach (1)"
            ],
            "Lancea": [
              "6 / 8”",
              "6",
              "5",
              "Throwing Weapon"
            ],
            "Spatha": [
              "5",
              "5",
              "5",
              ""
            ],
            "Clāva": [
              "3",
              "3",
              "4",
              "Sunder (2)"
            ]
          }
        },
        {
          "id": "sagittarius",
          "name": "Sagittāriī",
          "type": "Light Warrior",
          "desc": "auxiliary archers",
          "move": 7,
          "training": 5,
          "points": 18,
          "comps": [
            [
              3,
              4
            ],
            [
              2,
              4
            ]
          ],
          "equip": [
            "Arcus"
          ],
          "gear": [
            "Pugiō"
          ],
          "body": null,
          "shield": null,
          "opts": [
            {
              "label": "Armor",
              "kind": "swap",
              "choices": [
                {
                  "name": "No armor",
                  "c": 0
                },
                {
                  "name": "Light Armor",
                  "body": "Light Armor",
                  "c": 1
                },
                {
                  "name": "Medium Armor",
                  "body": "Medium Armor",
                  "c": 3
                }
              ]
            },
            {
              "label": "Spatha sword",
              "kind": "add",
              "w": [
                "Spatha"
              ],
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Volleymaster",
                  11
                ],
                [
                  "Bowmaster",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  11
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Arcus": [
              "24”",
              "5",
              "4",
              "Recurve Bow, Direct Fire"
            ],
            "Spatha": [
              "5",
              "4",
              "5",
              ""
            ],
            "Pugiō": [
              "1",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "cohors-equitata",
          "name": "Cohors Equitāta",
          "type": "Cavalry",
          "desc": "mixed-cohort cavalry",
          "move": 12,
          "training": 6,
          "points": 26,
          "comps": [
            [
              2,
              4
            ],
            [
              2,
              3
            ]
          ],
          "equip": [
            "Hasta"
          ],
          "gear": [
            "Spatha"
          ],
          "body": "Medium Armor",
          "shield": "Shield",
          "opts": [
            {
              "label": "Weapon",
              "kind": "swap",
              "choices": [
                {
                  "name": "Hasta spear",
                  "w": [
                    "Hasta"
                  ],
                  "c": 0
                },
                {
                  "name": "Lancea javelins",
                  "w": [
                    "Lancea"
                  ],
                  "c": 0
                }
              ]
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  13
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Rear Captain",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  16
                ]
              ]
            },
            {
              "one": [
                [
                  "Musician",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Feign Charge"
          ],
          "weapons": {
            "Hasta": [
              "8",
              "5",
              "6",
              ""
            ],
            "Lancea": [
              "6 / 8”",
              "5",
              "5",
              "Throwing Weapon"
            ],
            "Spatha": [
              "5",
              "5",
              "5",
              ""
            ]
          }
        },
        {
          "id": "cohors-equitata-retinue",
          "name": "Cohors Equitāta Retinue",
          "type": "Cavalry",
          "desc": "the prefect’s cavalry",
          "move": 10,
          "training": 7,
          "points": 25,
          "comps": [
            [
              1,
              4
            ]
          ],
          "equip": [
            "Hasta"
          ],
          "gear": [
            "Spatha"
          ],
          "body": "Medium Armor",
          "shield": "Shield",
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  16
                ],
                [
                  "Lord",
                  23
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Army Standard Bearer",
                  36
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Commander",
                  56
                ]
              ],
              "req": true
            }
          ],
          "rules": [
            "Feign Charge"
          ],
          "weapons": {
            "Hasta": [
              "8",
              "6",
              "6",
              ""
            ],
            "Spatha": [
              "5",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "explorator",
          "name": "Explōrātōrēs",
          "type": "Light Cavalry",
          "desc": "long-range scouts",
          "move": 14,
          "training": 7,
          "points": 22,
          "comps": [
            [
              2,
              3
            ],
            [
              1,
              4
            ]
          ],
          "equip": [],
          "gear": [
            "Spatha",
            "Pugiō"
          ],
          "body": null,
          "shield": "Shield",
          "opts": [
            {
              "label": "Lancea javelins",
              "kind": "add",
              "w": [
                "Lancea"
              ],
              "c": 3
            },
            {
              "label": "Light Armor",
              "kind": "add",
              "body": "Light Armor",
              "c": 3
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Birdmaster",
                  13
                ]
              ]
            },
            {
              "one": [
                [
                  "Ranger Captain",
                  11
                ]
              ]
            },
            {
              "one": [
                [
                  "Standard Bearer",
                  16
                ]
              ]
            }
          ],
          "rules": [
            "Scout",
            "Ambush"
          ],
          "weapons": {
            "Lancea": [
              "6 / 8”",
              "6",
              "5",
              "Throwing Weapon"
            ],
            "Spatha": [
              "5",
              "6",
              "5",
              ""
            ],
            "Pugiō": [
              "1",
              "7",
              "5",
              ""
            ]
          }
        },
        {
          "id": "scorpio",
          "name": "Scorpiō",
          "type": "Light Warmachine",
          "desc": "light bolt-thrower",
          "move": 5,
          "training": 6,
          "points": 8,
          "engine": 133,
          "engineUS": 3,
          "range": [
            3,
            6
          ],
          "equip": [
            "Scorpiō Bolt"
          ],
          "gear": [
            "Gladius",
            "Pugiō"
          ],
          "body": "Medium Armor",
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [],
          "weapons": {
            "Scorpiō Bolt": [
              "48”",
              "7",
              "8",
              "1 Attack. Direct Fire, Piercing Shot (1), Sunder (3), Massive Suppression (5), Cumbersome"
            ],
            "Gladius": [
              "4",
              "5",
              "6",
              "Thrusting Blade"
            ],
            "Pugiō": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        },
        {
          "id": "carroballista",
          "name": "Carroballista",
          "type": "Light Warmachine",
          "desc": "cart-mounted bolt-thrower",
          "move": 6,
          "training": 6,
          "points": 8,
          "engine": 123,
          "engineUS": 3,
          "range": [
            2,
            4
          ],
          "equip": [
            "Carroballista Bolt"
          ],
          "gear": [
            "Gladius",
            "Pugiō"
          ],
          "body": "Medium Armor",
          "shield": null,
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [],
          "custom": {
            "Mule Cart": "The war engine uses a 40mm x 60mm base. This unit may take the Run action, but cannot Shoot in a round it Runs. It turns as a Chariot (see Wheeled Vehicle)."
          },
          "weapons": {
            "Carroballista Bolt": [
              "36”",
              "6",
              "7",
              "1 Attack. Direct Fire, Piercing Shot (1), Sunder (2), Massive Suppression (3), Cumbersome"
            ],
            "Gladius": [
              "4",
              "5",
              "6",
              "Thrusting Blade"
            ],
            "Pugiō": [
              "1",
              "6",
              "5",
              ""
            ]
          }
        }
      ]
    },
    {
      "id": "aztec",
      "name": "Aztec Empire",
      "units": [
        {
          "id": "cuauhocelotl",
          "name": "Cuāuhocēlōmeh",
          "type": "Light Warrior",
          "desc": "Eagle and Jaguar warriors",
          "move": 7,
          "training": 7,
          "points": 15,
          "comps": [
            [
              3,
              5
            ],
            [
              2,
              4
            ]
          ],
          "equip": [
            "Mācuahuitl"
          ],
          "gear": [
            "Tecpatl"
          ],
          "body": "Ichcahuīpīlli",
          "shield": null,
          "armors": {
            "Chīmalli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater. +1 Armor against Shooting attacks while the unit has a Hold Action Token",
              "holdShoot": 1
            },
            "Ichcahuīpīlli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater"
            }
          },
          "opts": [
            {
              "label": "Tepoztōpīlli spear (replaces Mācuahuitl)",
              "kind": "count",
              "c": 1,
              "w": [
                "Tepoztōpīlli"
              ],
              "replaces": "Mācuahuitl",
              "group": "weapon"
            },
            {
              "label": "Quauholōlli club (replaces Mācuahuitl)",
              "kind": "count",
              "c": 0,
              "w": [
                "Quauholōlli"
              ],
              "replaces": "Mācuahuitl",
              "group": "weapon"
            },
            {
              "label": "Atlatl dart-thrower (Mācuahuitl models)",
              "kind": "count",
              "c": 3,
              "w": [
                "Atlatl"
              ],
              "with": "Mācuahuitl"
            },
            {
              "label": "Chīmalli shields (whole unit)",
              "kind": "add",
              "shield": "Chīmalli",
              "c": 1
            },
            {
              "label": "Atlatl dart-thrower (Quauholōlli models)",
              "kind": "count",
              "c": 3,
              "w": [
                "Atlatl"
              ],
              "with": "Quauholōlli",
              "pos": 2.5
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  9
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Shaman",
                  13
                ],
                [
                  "Standard Bearer",
                  19
                ],
                [
                  "Ranger Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [
            "Mixed Unit"
          ],
          "weapons": {
            "Mācuahuitl": [
              "4",
              "6",
              "3",
              "Melee Suppression, Cleaving Blade (3)"
            ],
            "Tepoztōpīlli": [
              "8",
              "6",
              "4",
              "Melee Suppression. -1 Strength against Armor 3 or Greater"
            ],
            "Quauholōlli": [
              "3",
              "4",
              "4",
              "Sunder (2)"
            ],
            "Atlatl": [
              "14”",
              "4",
              "5",
              "Throwing Weapon. On hit, increase the amount of Morale lost to Suppression from 1 to 2"
            ],
            "Tecpatl": [
              "1",
              "6",
              "4",
              ""
            ]
          },
          "custom": {
            "Matched Armor": "Every model in the unit must have the same armor."
          }
        },
        {
          "id": "cuauhocelotl-retinue",
          "name": "Cuāuhocēlōmeh Retinue",
          "type": "Light Warrior",
          "desc": "the commander’s Eagle and Jaguar warriors",
          "move": 6,
          "training": 8,
          "points": 15,
          "comps": [
            [
              1,
              5
            ]
          ],
          "equip": [
            "Mācuahuitl"
          ],
          "gear": [
            "Tecpatl"
          ],
          "body": "Ichcahuīpīlli",
          "shield": "Chīmalli",
          "armors": {
            "Chīmalli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater. +1 Armor against Shooting attacks while the unit has a Hold Action Token",
              "holdShoot": 1
            },
            "Ichcahuīpīlli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater"
            }
          },
          "opts": [],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ],
                [
                  "Shaman",
                  13
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Commander",
                  56
                ],
                [
                  "Army Musician",
                  80
                ],
                [
                  "Army Standard Bearer",
                  40
                ],
                [
                  "Lord",
                  27
                ]
              ],
              "req": true
            }
          ],
          "rules": [],
          "weapons": {
            "Mācuahuitl": [
              "4",
              "6",
              "3",
              "Melee Suppression, Cleaving Blade (3)"
            ],
            "Tecpatl": [
              "1",
              "6",
              "4",
              ""
            ]
          }
        },
        {
          "id": "cuachic",
          "name": "Cuāchicqueh",
          "type": "Light Warrior",
          "desc": "the Shorn Ones",
          "move": 7,
          "training": 8,
          "points": 18,
          "comps": [
            [
              3,
              4
            ],
            [
              2,
              4
            ]
          ],
          "equip": [
            "Mācuahuitl"
          ],
          "gear": [
            "Tecpatl"
          ],
          "body": "Ichcahuīpīlli",
          "shield": null,
          "armors": {
            "Chīmalli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater. +1 Armor against Shooting attacks while the unit has a Hold Action Token",
              "holdShoot": 1
            },
            "Ichcahuīpīlli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater"
            }
          },
          "opts": [
            {
              "label": "Tepoztōpīlli spear (replaces Mācuahuitl)",
              "kind": "count",
              "c": 1,
              "w": [
                "Tepoztōpīlli"
              ],
              "replaces": "Mācuahuitl",
              "group": "weapon"
            },
            {
              "label": "Quauholōlli club (replaces Mācuahuitl)",
              "kind": "count",
              "c": 0,
              "w": [
                "Quauholōlli"
              ],
              "replaces": "Mācuahuitl",
              "group": "weapon"
            },
            {
              "label": "Atlatl dart-thrower (Mācuahuitl models)",
              "kind": "count",
              "c": 3,
              "w": [
                "Atlatl"
              ],
              "with": "Mācuahuitl"
            },
            {
              "label": "Chīmalli shields (whole unit)",
              "kind": "add",
              "shield": "Chīmalli",
              "c": 1
            },
            {
              "label": "Atlatl dart-thrower (Quauholōlli models)",
              "kind": "count",
              "c": 3,
              "w": [
                "Atlatl"
              ],
              "with": "Quauholōlli",
              "pos": 2.5
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  11
                ]
              ],
              "req": true
            },
            {
              "one": [
                [
                  "Shaman",
                  13
                ],
                [
                  "Standard Bearer",
                  21
                ],
                [
                  "Ranger Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [
            "Disciplined",
            "Mixed Unit"
          ],
          "weapons": {
            "Mācuahuitl": [
              "4",
              "6",
              "3",
              "Melee Suppression, Cleaving Blade (3)"
            ],
            "Tepoztōpīlli": [
              "8",
              "6",
              "4",
              "Melee Suppression. -1 Strength against Armor 3 or Greater"
            ],
            "Quauholōlli": [
              "3",
              "4",
              "4",
              "Sunder (2)"
            ],
            "Atlatl": [
              "14”",
              "4",
              "5",
              "Throwing Weapon. On hit, increase the amount of Morale lost to Suppression from 1 to 2"
            ],
            "Tecpatl": [
              "1",
              "6",
              "4",
              ""
            ]
          },
          "custom": {
            "Shorn Ones": "A model with both Ichcahuīpīlli and Chīmalli loses only 1 Armor, not 2, against Weapon Attacks with Strength 6 or Greater.",
            "Matched Armor": "Every model in the unit must have the same armor."
          },
          "shorn": true
        },
        {
          "id": "yaonamicqui",
          "name": "Yāōnāmicqueh",
          "type": "Skirmishing Warrior",
          "desc": "novice warriors",
          "move": 7,
          "training": 5,
          "points": 10,
          "range": [
            15,
            20
          ],
          "equip": [
            "Mācuahuitl"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "armors": {
            "Chīmalli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater. +1 Armor against Shooting attacks while the unit has a Hold Action Token",
              "holdShoot": 1
            },
            "Ichcahuīpīlli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater"
            }
          },
          "opts": [
            {
              "label": "Tepoztōpīlli spear (replaces Mācuahuitl)",
              "kind": "count",
              "c": 1,
              "w": [
                "Tepoztōpīlli"
              ],
              "replaces": "Mācuahuitl",
              "group": "weapon"
            },
            {
              "label": "Quauholōlli club (replaces Mācuahuitl)",
              "kind": "count",
              "c": 0,
              "w": [
                "Quauholōlli"
              ],
              "replaces": "Mācuahuitl",
              "group": "weapon"
            },
            {
              "label": "Chīmalli shields (whole unit)",
              "kind": "add",
              "shield": "Chīmalli",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Ranger Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [
            "Mixed Unit",
            "Surefooted (Woodland)"
          ],
          "weapons": {
            "Mācuahuitl": [
              "4",
              "5",
              "3",
              "Melee Suppression, Cleaving Blade (3)"
            ],
            "Tepoztōpīlli": [
              "8",
              "5",
              "4",
              "Melee Suppression. -1 Strength against Armor 3 or Greater"
            ],
            "Quauholōlli": [
              "3",
              "3",
              "4",
              "Sunder (2)"
            ]
          },
          "custom": {
            "Matched Armor": "Every model in the unit must have the same armor."
          }
        },
        {
          "id": "quimichtin",
          "name": "Quimichtin",
          "type": "Skirmishing Warrior",
          "desc": "spies and scouts",
          "move": 7,
          "training": 7,
          "points": 13,
          "range": [
            4,
            8
          ],
          "equip": [],
          "gear": [
            "Tecpatl"
          ],
          "body": null,
          "shield": null,
          "armors": {
            "Chīmalli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater. +1 Armor against Shooting attacks while the unit has a Hold Action Token",
              "holdShoot": 1
            },
            "Ichcahuīpīlli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater"
            }
          },
          "opts": [
            {
              "label": "Tepoztōpīlli spear (replaces Tecpatl)",
              "kind": "count",
              "c": 3,
              "w": [
                "Tepoztōpīlli"
              ]
            },
            {
              "label": "Chīmalli shields (whole unit)",
              "kind": "add",
              "shield": "Chīmalli",
              "c": 1
            }
          ],
          "chars": [],
          "rules": [
            "Scout",
            "Surefooted",
            "Mixed Unit"
          ],
          "custom": {
            "Little Mouse": "If this unit is deployed via the Scout special rule, after the unit is placed, the opponent shows the controlling player 1 Command Card they did not pick, at random.",
            "Matched Armor": "Every model in the unit must have the same armor."
          },
          "weapons": {
            "Tepoztōpīlli": [
              "8",
              "6",
              "4",
              "Melee Suppression. -1 Strength against Armor 3 or Greater"
            ],
            "Tecpatl": [
              "1",
              "6",
              "4",
              ""
            ]
          }
        },
        {
          "id": "yaominqui",
          "name": "Yāōminqueh",
          "type": "Skirmishing Warrior",
          "desc": "archers and slingers",
          "move": 7,
          "training": 5,
          "points": 26,
          "range": [
            10,
            15
          ],
          "equip": [
            "Tēmātlatl"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "armors": {
            "Chīmalli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater. +1 Armor against Shooting attacks while the unit has a Hold Action Token",
              "holdShoot": 1
            },
            "Ichcahuīpīlli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater"
            }
          },
          "opts": [
            {
              "label": "Tlahhuītōlli bow (replaces sling)",
              "kind": "count",
              "c": 0,
              "w": [
                "Tlahhuītōlli"
              ],
              "replaces": "Tēmātlatl"
            },
            {
              "label": "Chīmalli shields (whole unit)",
              "kind": "add",
              "shield": "Chīmalli",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Ranger Captain",
                  8
                ]
              ]
            }
          ],
          "rules": [
            "Mixed Unit",
            "Surefooted (Woodland)"
          ],
          "weapons": {
            "Tēmātlatl": [
              "24”",
              "5",
              "3",
              "Wide Attack. On hit, increase the amount of Morale lost to Suppression from 1 to 2"
            ],
            "Tlahhuītōlli": [
              "20”",
              "5",
              "4",
              "Direct Fire"
            ]
          },
          "custom": {
            "Matched Armor": "Every model in the unit must have the same armor."
          }
        },
        {
          "id": "yaomotlatqui",
          "name": "Yāōmotlatqueh",
          "type": "Skirmishing Warrior",
          "desc": "atlatl dart throwers",
          "move": 7,
          "training": 5,
          "points": 20,
          "range": [
            6,
            10
          ],
          "equip": [
            "Atlatl"
          ],
          "gear": [],
          "body": null,
          "shield": null,
          "armors": {
            "Chīmalli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater. +1 Armor against Shooting attacks while the unit has a Hold Action Token",
              "holdShoot": 1
            },
            "Ichcahuīpīlli": {
              "v": 1,
              "vs6": 1,
              "text": "-1 Armor against Weapon Attacks with Strength 6 or Greater"
            }
          },
          "opts": [
            {
              "label": "Mācuahuitl sword",
              "kind": "count",
              "c": 1,
              "w": [
                "Mācuahuitl"
              ]
            },
            {
              "label": "Chīmalli shields (whole unit)",
              "kind": "add",
              "shield": "Chīmalli",
              "c": 1
            }
          ],
          "chars": [
            {
              "one": [
                [
                  "Lead Captain",
                  7
                ],
                [
                  "Skirmish Captain",
                  11
                ]
              ]
            }
          ],
          "rules": [
            "Ambush",
            "Mixed Unit",
            "Surefooted (Woodland)"
          ],
          "weapons": {
            "Atlatl": [
              "14”",
              "4",
              "5",
              "Throwing Weapon. On hit, increase the amount of Morale lost to Suppression from 1 to 2"
            ],
            "Mācuahuitl": [
              "4",
              "4",
              "3",
              "Melee Suppression, Cleaving Blade (3)"
            ]
          },
          "custom": {
            "Matched Armor": "Every model in the unit must have the same armor."
          }
        }
      ]
    }
  ],
  "labels": {
    "Máchaira": "long slashing sword",
    "Gaîsos": "javelins",
    "Tukul": "stone-headed mace",
    "Ilar": "throwsticks",
    "Ĝešbu": "javelins",
    "Daluš": "sling",
    "Ĝešpan": "simple bow",
    "Qaštum": "composite bow",
    "Ĝiš-gíd-da": "long spear",
    "Ha-zi-in": "bronze axe",
    "Pāšum": "duckbill axe",
    "Gú-è": "studded cape",
    "Kunga": "donkey-onager hybrids",
    "Šukur": "bronze spear",
    "Šukur.Tur": "bronze javelins",
    "Ḫa.Zi.In": "bronze battle-axe",
    "Giš.Tukul": "wooden war club",
    "Gír.Gal": "bronze sword",
    "Gír.Gal.Gur": "curved sickle sword",
    "Gír": "bronze dagger",
    "Giš.Ban": "bow",
    "Kuš.Daluš": "sling",
    "Túg.ŠirʾAm": "long scale coat",
    "Aršti": "throwing spear",
    "Arštaya": "javelins",
    "Θanu": "composite bow",
    "Akīnakah": "short sword",
    "Akīnakah Kamna": "dagger",
    "Fradaxšanā": "sling",
    "Kamanda": "lasso",
    "Sagaris": "battle-axe",
    "Dāça": "scythe blades",
    "Spara": "large wicker shield",
    "Dóry": "long spear",
    "Xíphos": "short sword",
    "Kopís": "curved chopping sword",
    "Lakōnikón Xíphos": "short Spartan sword",
    "Akóntion": "javelins",
    "Encheirídion": "dagger",
    "Tóxon": "bow",
    "Sphendónē": "lead-bullet sling",
    "Pīlum": "heavy javelin",
    "Lancea": "light javelins",
    "Hasta": "thrusting spear",
    "Gladius": "short sword",
    "Spatha": "long sword",
    "Pugiō": "dagger",
    "Clāva": "wooden mace",
    "Arcus": "composite bow",
    "Scorpiō Bolt": "iron-headed bolt",
    "Carroballista Bolt": "iron-headed bolt",
    "Mācuahuitl": "obsidian-edged sword",
    "Tepoztōpīlli": "obsidian-bladed spear",
    "Quauholōlli": "ball-headed club",
    "Atlatl": "dart-thrower",
    "Tecpatl": "flint dagger",
    "Tēmātlatl": "sling",
    "Tlahhuītōlli": "bow",
    "Ichcahuīpīlli": "quilted cotton armor",
    "Chīmalli": "round shield",
    "Phásganon": "bronze slashing sword",
    "Énchos": "spear",
    "Machaera Hispāna": "falcata",
    "Rhomphaía": "two-handed curved blade",
    "Sīca": "curved dagger",
    "Aġeġn": "longbow",
    "Nizak": "javelins",
    "Dašoyn": "dagger",
    "Parsatik": "sling",
    "Rìu Xéo": "bronze boot-shaped axe",
    "Dao Găm": "bronze dagger",
    "Funda Longa": "long sling",
    "Funda Media": "medium sling",
    "Funda Brevis": "short sling",
    "Pḏt": "long self bow",
    "Bꜣgsw": "dagger",
    "Contus": "heavy lance",
    "Θanvar": "composite bow",
    "Karəta": "dagger",
    "Iaculum Numidicum": "javelins",
    "Culter": "knife",
    "Qaštā": "composite bow",
    "Rumḥā": "javelins",
    "Sakkīnā": "knife",
    "Sárisa": "pike",
    "Xystón": "cavalry lance",
    "Lónchē": "spear",
    "Oxybelḗs": "heavy bolt",
    "Makedonikḗ Aspís": "Macedonian shield",
    "Ḥḏ": "mace",
    "ꜥmꜥꜣt": "throwstick",
    "Nỉwy": "spear",
    "Nsỉwt": "javelins",
    "Zft": "long sword",
    "ꜥb": "composite bow",
    "Ḫpš": "khopesh",
    "Mỉnb": "axe",
    "Ỉqḥw": "two-handed mace-axe",
    "Ḥrp": "long sword",
    "Dhanus": "longbow",
    "Khaḍga": "two-handed sword",
    "Carman": "hide shield",
    "Tomara": "javelins",
    "Kunta": "spear",
    "Asi": "sword",
    "Śakti": "short spear",
    "Paraśu": "axe",
    "Cāpa": "bow",
    "Prāsa": "darts",
    "Kṣurikā": "knife",
    "Rmḥ": "spear",
    "Mʾklt": "dagger",
    "Gladius Hispāniēnsis": "Spanish sword",
    "Ḥrb": "sword",
    "Saunion": "heavy javelin",
    "Ensis": "sword",
    "Soliferreum": "all-iron javelin",
    "Iaculum": "javelins",
    "Gladius Gallicus": "long sword",
    "Kdn": "javelins",
    "Asmarû": "spear",
    "Ariktu": "lance",
    "Kakku": "mace",
    "Namṣaru": "sword",
    "Patru": "dagger",
    "Ḫuṭāru": "studded club",
    "Qaštu": "composite bow",
    "Qaštu Itu'ayītu": "bow",
    "Aspu": "sling",
    "Sariam": "scale coat",
    "Kabābu": "pavise",
    "Gaison": "spear",
    "Kladios": "long sword",
    "Matara": "javelins",
    "Kladiolos": "dagger",
    "Taballa": "sling",
    "Framea": "throwing spear",
    "Gaizaz": "javelins",
    "Fustis": "club",
    "Dargāršti": "spear",
    "Qua": "dagger-axe",
    "Nỏ": "crossbow",
    "Kwaj": "dagger-axe",
    "Krak": "halberd",
    "Do": "blunt pole weapon",
    "Skrams": "bronze long sword",
    "Na": "crossbow",
    "Kwəng": "bow",
    "Truk Na": "bamboo crossbow",
    "Mu": "spear",
    "Kəj": "KUHY",
    "Paj": "sword-staff"
  },
  "say": {
    "Eren": "EH-ren",
    "Šub-lugal": "shoob-LOO-gal",
    "Aga-ús": "AH-gah OOS",
    "Guruš": "GOO-roosh",
    "Lú-ĝešpan": "loo-NGESH-pahn",
    "Martu": "MAR-too",
    "Lú-ĝešbu": "loo-NGESH-boo",
    "Lú-daluš": "loo-DAH-loosh",
    "Gigir": "GIH-geer",
    "Gigir-tur": "GIH-geer TOOR",
    "Tukul": "TOO-kool",
    "Ilar": "EE-lar",
    "Ĝešbu": "NGESH-boo",
    "Daluš": "DAH-loosh",
    "Ĝešpan": "NGESH-pahn",
    "Qaštum": "KASH-toom",
    "Ĝiš-gíd-da": "ngish-GID-dah",
    "Ha-zi-in": "HAH-zee-in",
    "Pāšum": "PAH-shoom",
    "Gú-è": "GOO-eh",
    "Kunga": "KOON-gah",
    "Šukur": "SHOO-koor",
    "Gír": "GEER",
    "Mnfꜣt": "MEN-fat",
    "Nḫtw-ꜥ": "NEKH-too AH",
    "Styw": "SET-yoo",
    "Nfrw": "NEF-er-oo",
    "Šrdn": "SHER-den",
    "Nꜥrn": "NAH-rin",
    "Pḥrrw": "peh-HER-er-oo",
    "Snnyw": "seh-NEN-yoo",
    "Pr-ꜥꜣ": "per AH",
    "Mšꜥ": "MESH-ah",
    "Ḏꜣmw": "JAH-moo",
    "ꜥḥꜣwtyw": "ah-HAH-wet-yoo",
    "Mšwš": "MESH-wesh",
    "Pḏtyw": "ped-JET-yoo",
    "Šmsw": "SHEM-soo",
    "Mḏꜣyw": "MED-jah-yoo",
    "Ssmtyw": "ses-MET-yoo",
    "Wrrywt": "WER-er-ee-wet",
    "Pḏt": "PED-jet",
    "Bꜣgsw": "BAH-ges-oo",
    "Ḥḏ": "HEJ",
    "ꜥmꜥꜣt": "AH-mah-at",
    "Nỉwy": "NEE-wee",
    "Nsỉwt": "nes-EE-oot",
    "Zft": "SEF-et",
    "ꜥb": "AHB",
    "Ḫpš": "KHEP-esh",
    "Mỉnb": "MEE-neb",
    "Ỉqḥw": "ee-KEH-hoo",
    "Ḥrp": "HER-ep",
    "Nam.Ra": "NAHM-rah",
    "Karaš Ḫatti": "KAH-rash KHAT-tee",
    "Mešedi": "meh-SHEH-dee",
    "Giš.Ban Ḫatti": "gish-BAHN KHAT-tee",
    "Giš.Ban Arzawa": "gish-BAHN ar-ZAH-wah",
    "Šukur.Tur Ḫatti": "shoo-koor-TOOR KHAT-tee",
    "Šukur.Tur Kaška": "shoo-koor-TOOR KASH-kah",
    "Anše.Kur.Ra Ḫatti": "AN-sheh KOOR-rah KHAT-tee",
    "Anše.Kur.Ra Mittanni": "AN-sheh KOOR-rah mit-TAN-nee",
    "Šukur.Tur": "shoo-koor-TOOR",
    "Ḫa.Zi.In": "KHAH-zee-in",
    "Giš.Tukul": "gish-TOO-kool",
    "Gír.Gal": "geer-GAL",
    "Gír.Gal.Gur": "geer-gal-GOOR",
    "Giš.Ban": "gish-BAHN",
    "Kuš.Daluš": "koosh-DAH-loosh",
    "Túg.ŠirʾAm": "toog-SHEER-am",
    "Sparabārā": "spa-ra-BAH-rah",
    "Kardakā": "KAR-da-kah",
    "Anušiyā": "ah-NOO-shee-yah",
    "Takabārā": "ta-ka-BAH-rah",
    "Asabārā": "a-sa-BAH-rah",
    "Bāxtriya": "BAHKH-tree-yah",
    "Asagartiyā": "a-sa-gar-TEE-yah",
    "Sakā": "SAH-kah",
    "Raθā": "RA-thah",
    "Raθā-Dāça": "RA-thah DAH-sah",
    "Pīrū": "PEE-roo",
    "Aršti": "ARSH-tee",
    "Arštaya": "arsh-TAH-yah",
    "Θanu": "THAH-noo",
    "Akīnakah": "a-KEE-na-kah",
    "Akīnakah Kamna": "a-KEE-na-kah KAM-nah",
    "Fradaxšanā": "fra-dakh-SHAH-nah",
    "Kamanda": "ka-MAN-dah",
    "Sagaris": "SAG-a-ris",
    "Dāça": "DAH-sah",
    "Spara": "SPAH-rah",
    "Hoplîtai": "hop-LEE-tie",
    "Hieròs Lóchos": "hee-er-OSS LOKH-oss",
    "Peltastaí": "pel-tas-TIE",
    "Toxótai": "tox-OH-tie",
    "Sphendonêtai": "sfen-don-AY-tie",
    "Psiloí": "psee-LOY",
    "Hippeîs": "hip-PAYS",
    "Pezhétairoi": "ped-zeh-TIE-roy",
    "Hypaspistaí": "hy-pas-pis-TIE",
    "Agēma": "AH-gay-mah",
    "Argyráspides": "ar-gy-RAS-pi-dees",
    "Thureophóroi": "thoo-reh-oh-FOR-oy",
    "Agriânes": "ag-ree-AH-nes",
    "Hetaîroi": "het-EYE-roy",
    "Basilikḕ Ílē": "ba-si-li-KAY EE-lay",
    "Thessaloì Hippeîs": "thes-sa-LOY hip-PAYS",
    "Pródromoi": "PROD-ro-moy",
    "Tarantînoi": "ta-ran-TEE-noy",
    "Eléphantes": "el-EF-an-tes",
    "Oxybeleîs": "ox-ee-bel-AYS",
    "Dóry": "DOR-ee",
    "Xíphos": "KSEE-foss",
    "Kopís": "ko-PEES",
    "Lakōnikón Xíphos": "la-koh-ni-KON KSEE-foss",
    "Akóntion": "a-KON-tee-on",
    "Encheirídion": "en-khay-RID-ee-on",
    "Tóxon": "TOK-son",
    "Sphendónē": "sfen-DOH-nay",
    "Sárisa": "SAH-ri-sah",
    "Xystón": "ksis-TON",
    "Lónchē": "LON-khay",
    "Oxybelḗs": "ox-ee-bel-AYS",
    "Makedonikḗ Aspís": "ma-ke-do-ni-KAY as-PEES",
    "Máchaira": "MAKH-eye-rah",
    "Gaîsos": "GUY-sos",
    "Phásganon": "FAS-ga-non",
    "Énchos": "EN-khos",
    "Rhomphaía": "rom-PIE-ah",
    "Lēgiōnāriī": "lay-gee-oh-NAH-ree-ee",
    "Veterānī": "weh-teh-RAH-nee",
    "Praetōriānī": "pry-toh-ree-AH-nee",
    "Auxilia": "owk-SIL-ee-ah",
    "Sagittāriī": "sa-git-TAH-ree-ee",
    "Cohors Equitāta": "KO-hors eh-kwee-TAH-tah",
    "Explōrātōrēs": "ex-ploh-rah-TOH-rays",
    "Scorpiō": "SKOR-pee-oh",
    "Carroballista": "kar-ro-bal-LIS-tah",
    "Pīlum": "PEE-loom",
    "Lancea": "LAN-keh-ah",
    "Hasta": "HAS-tah",
    "Gladius": "GLAH-dee-oos",
    "Spatha": "SPAH-thah",
    "Pugiō": "POO-gee-oh",
    "Clāva": "KLAH-wah",
    "Arcus": "AR-koos",
    "Scorpiō Bolt": "SKOR-pee-oh",
    "Carroballista Bolt": "kar-ro-bal-LIS-tah",
    "Machaera Hispāna": "MAH-khai-rah his-PAH-nah",
    "Sīca": "SEE-kah",
    "Funda Longa": "FOON-dah LON-gah",
    "Funda Media": "FOON-dah MEH-dee-ah",
    "Funda Brevis": "FOON-dah BREH-wis",
    "Contus": "KON-toos",
    "Iaculum Numidicum": "YAH-koo-loom noo-MID-ih-koom",
    "Culter": "KOOL-ter",
    "Cuāuhocēlōmeh": "kwow-oh-seh-LOH-meh",
    "Cuāchicqueh": "kwah-CHEEK-keh",
    "Yāōnāmicqueh": "yah-oh-nah-MEEK-keh",
    "Quimichtin": "kee-MEECH-teen",
    "Yāōminqueh": "yah-oh-MEEN-keh",
    "Yāōmotlatqueh": "yah-oh-moh-TLAHT-keh",
    "Mācuahuitl": "mah-KWAH-weetl",
    "Tepoztōpīlli": "teh-pohs-toh-PEEL-lee",
    "Quauholōlli": "kwow-oh-LOHL-lee",
    "Atlatl": "AHT-lahtl",
    "Tecpatl": "TEK-pahtl",
    "Tēmātlatl": "teh-MAH-tlahtl",
    "Tlahhuītōlli": "tlah-wee-TOHL-lee",
    "Ichcahuīpīlli": "eech-kah-wee-PEEL-lee",
    "Chīmalli": "chee-MAHL-lee",
    "Aġeġn": "ah-GHEGHN",
    "Nizak": "nee-ZAHK",
    "Dašoyn": "dah-SHOYN",
    "Parsatik": "par-sah-TEEK",
    "Rìu Xéo": "ZEE-oo SEH-oh",
    "Dao Găm": "ZOW GAHM",
    "Qaštā": "KASH-tah",
    "Rumḥā": "ROOM-khah",
    "Sakkīnā": "sak-KEE-nah",
    "Θanvar": "THAN-var",
    "Karəta": "KAR-eh-tah",
    "Dhanvin": "DHUN-vin",
    "Carmin": "CHUR-min",
    "Maula": "MOW-luh",
    "Śreṇībala": "SHRAY-nee-buh-luh",
    "Āṭavika": "AH-tuh-vi-kuh",
    "Aśvāroha": "ush-VAH-ro-huh",
    "Ratha": "RUH-tuh",
    "Hastin": "HUS-tin",
    "Rājahastin": "RAH-juh-hus-tin",
    "Dhanus": "DHUH-noos",
    "Khaḍga": "KHUD-guh",
    "Carman": "CHUR-mun",
    "Tomara": "TOH-muh-ruh",
    "Kunta": "KOON-tuh",
    "Asi": "UH-see",
    "Śakti": "SHUK-tee",
    "Paraśu": "PUH-ruh-shoo",
    "Cāpa": "CHAH-puh",
    "Prāsa": "PRAH-suh",
    "Kṣurikā": "KSHOO-ri-kah",
    "Lbym": "loo-BEEM",
    "ʿm Qrtḥdšt": "AHM kart-HAH-dasht",
    "Mḥnt Qdšt": "mah-HAH-nat keh-DOH-shat",
    "Campānī": "kam-PAH-nee",
    "Caetrātī": "kye-TRAH-tee",
    "Ligurēs": "LIG-oo-rays",
    "Equitēs Gallī": "EH-kwih-tays GAL-lee",
    "Pršm hRb": "par-SHEEM hah-RAB",
    "Equitēs Campānī": "EH-kwih-tays kam-PAH-nee",
    "Equitēs Hispānī": "EH-kwih-tays his-PAH-nee",
    "Plm": "pee-LEEM",
    "Rmḥ": "ROH-makh",
    "Mʾklt": "mah-ah-KEH-let",
    "Gladius Hispāniēnsis": "GLAH-dee-oos his-pah-nee-EN-sis",
    "Ḥrb": "KHEH-reb",
    "Saunion": "SOW-nee-on",
    "Ensis": "EN-sis",
    "Soliferreum": "so-lih-FER-reh-oom",
    "Iaculum": "YAH-koo-loom",
    "Gladius Gallicus": "GLAH-dee-oos GAL-lih-koos",
    "Kdn": "kee-DOHN",
    "Qurādū": "koo-RAH-doo",
    "Ṣāb Qašti": "TSAHB KASH-tee",
    "Kiṣir Šarrūti": "KIH-tsir shar-ROO-tee",
    "Ša Šēpē": "shah SHAY-pay",
    "Ṣāb Šarri": "TSAHB SHAR-ree",
    "Itu'ayū": "ih-too-AH-yoo",
    "Gurrāyū": "goor-RAH-yoo",
    "Kallāpū": "kal-LAH-poo",
    "Ša Pētḫalli": "shah payt-KHAL-lee",
    "Narkabāti": "nar-kah-BAH-tee",
    "Mugerri Šarri": "moo-GER-ree SHAR-ree",
    "Asmarû": "as-mah-ROO",
    "Ariktu": "ah-RIK-too",
    "Kakku": "KAK-koo",
    "Namṣaru": "nam-TSAH-roo",
    "Patru": "PAT-roo",
    "Ḫuṭāru": "khoo-TAH-roo",
    "Qaštu": "KASH-too",
    "Qaštu Itu'ayītu": "KASH-too ih-too-ah-YEE-too",
    "Aspu": "AS-poo",
    "Sariam": "SAH-ree-am",
    "Kabābu": "kah-BAH-boo",
    "Korioi": "KOR-ee-oy",
    "Ambaktoi Retinue": "am-BAK-toy",
    "Harjōz": "HAR-yohz",
    "Gasinþōz Retinue": "gah-SIN-thohz",
    "Agrestēs": "ah-GRES-tays",
    "Centeni": "ken-TAY-nee",
    "Gaisatoi": "gai-SAH-toy",
    "Gaisarioi": "gai-SAR-ee-oy",
    "Pritanī": "PRIT-ah-nee",
    "Jungōz": "YOONG-ohz",
    "Eporedoi": "ep-oh-RED-oy",
    "Marhōz": "MAR-khohz",
    "Gaison": "GAI-son",
    "Kladios": "KLAD-ee-os",
    "Matara": "MAT-ah-rah",
    "Kladiolos": "klad-ee-OH-los",
    "Taballa": "tah-BAL-lah",
    "Framea": "FRAH-meh-ah",
    "Gaizaz": "GAI-zaz",
    "Fustis": "FOOS-tis",
    "Dargāršti": "dar-GAR-shtee",
    "Qua": "KWAH",
    "Nỏ": "NAW",
    "Krap Tsut": "KRAHP TSOOT",
    "Rang Trung Retinue": "RAHNG TROONG",
    "Rang Trung": "RAHNG TROONG",
    "Geng Da": "GENG DAH",
    "Kwat Trang": "KWAHT TRAHNG",
    "Dzen Pong": "DZEN PONG",
    "Brak Kra Ləj": "BRAHK KRAH LUH-ee",
    "Gajs Srə": "GAYS SRUH",
    "Ləngs": "LUHNGS",
    "Ka Ləngs Retinue": "KAH LUHNGS",
    "Ka Ləngs": "KAH LUHNGS",
    "Kwaj": "KWAI",
    "Krak": "KRAHK",
    "Do": "DOH",
    "Skrams": "SKRAHMS",
    "Na": "NAH",
    "Kwəng": "KWUHNG",
    "Truk Na": "TROOK NAH",
    "Mu": "MOO",
    "Kəj": "KUHY",
    "Šmsw n Ḥm.f": "SHEM-soo en hem-EF",
    "Nga Tsut": "NGAH TSOOT",
    "Paj": "PAI"
  },
  "mercs": {
    "id": "mercs",
    "name": "Supplemental Mercenaries",
    "units": [
      {
        "id": "greek-hoplites",
        "name": "Greek Hoplites",
        "type": "Warrior",
        "move": 6,
        "training": 6,
        "points": 19,
        "comps": [
          [
            4,
            5
          ],
          [
            3,
            5
          ]
        ],
        "equip": [
          "Dóry"
        ],
        "gear": [
          "Xíphos"
        ],
        "body": null,
        "shield": "Heavy Shield",
        "opts": [
          {
            "label": "Light Armor",
            "kind": "add",
            "body": "Light Armor",
            "c": 1
          }
        ],
        "chars": [
          {
            "one": [
              [
                "Lead Captain",
                7
              ]
            ]
          },
          {
            "one": [
              [
                "Rear Captain",
                7
              ]
            ]
          },
          {
            "one": [
              [
                "Musician",
                7
              ]
            ]
          }
        ],
        "rules": [
          "Phalanx",
          "Mercenary"
        ],
        "weapons": {
          "Dóry": [
            "10",
            "5",
            "6",
            "Reach (1), Unwieldy (1)"
          ],
          "Xíphos": [
            "3",
            "5",
            "6",
            "Parrying Blade"
          ]
        },
        "custom": {
          "The Ten Thousand": "This unit does not automatically fail Break Tests during Mass Panic."
        }
      },
      {
        "id": "iberian-shock-troops",
        "name": "Iberian Shock Troops",
        "type": "Warrior",
        "move": 6,
        "training": 6,
        "points": 18,
        "comps": [
          [
            4,
            4
          ],
          [
            3,
            5
          ]
        ],
        "equip": [
          "Machaera Hispāna"
        ],
        "gear": [
          "Pugiō"
        ],
        "body": "Light Armor",
        "shield": "Heavy Shield",
        "opts": [],
        "chars": [
          {
            "one": [
              [
                "Lead Captain",
                7
              ]
            ]
          },
          {
            "one": [
              [
                "Musician",
                7
              ],
              [
                "Standard Bearer",
                11
              ]
            ]
          }
        ],
        "rules": [
          "Mercenary"
        ],
        "weapons": {
          "Machaera Hispāna": [
            "4",
            "4",
            "5",
            "Cleaving Blade (3)"
          ],
          "Pugiō": [
            "1",
            "6",
            "5",
            ""
          ]
        }
      },
      {
        "id": "galatian-warriors",
        "name": "Galatian Warriors",
        "type": "Warrior",
        "move": 6,
        "training": 5,
        "points": 15,
        "comps": [
          [
            4,
            5
          ],
          [
            3,
            4
          ]
        ],
        "equip": [
          "Máchaira"
        ],
        "gear": [],
        "body": null,
        "shield": "Heavy Shield",
        "opts": [
          {
            "label": "Gaîsos javelins",
            "kind": "add",
            "w": [
              "Gaîsos"
            ],
            "c": 1
          },
          {
            "label": "Medium Armor",
            "kind": "add",
            "body": "Medium Armor",
            "c": 3
          }
        ],
        "chars": [
          {
            "one": [
              [
                "Tribal Leader",
                9
              ]
            ]
          },
          {
            "one": [
              [
                "Musician",
                7
              ]
            ]
          }
        ],
        "rules": [
          "Frenzy",
          "Mercenary"
        ],
        "weapons": {
          "Máchaira": [
            "5",
            "5",
            "5",
            "Cleaving Blade (2)"
          ],
          "Gaîsos": [
            "6 / 8”",
            "5",
            "6",
            "Throwing Weapon"
          ]
        }
      },
      {
        "id": "lydian-houndsmen",
        "name": "Lydian Houndsmen",
        "type": "Warrior",
        "move": 6,
        "training": 5,
        "points": 22,
        "comps": [
          [
            3,
            5
          ],
          [
            2,
            6
          ]
        ],
        "equip": [
          "Dóry",
          "Hound"
        ],
        "gear": [
          "Kopís"
        ],
        "body": "Light Armor",
        "shield": "Shield",
        "opts": [],
        "chars": [
          {
            "one": [
              [
                "Houndmaster",
                13
              ]
            ],
            "req": true
          },
          {
            "one": [
              [
                "Lead Captain",
                7
              ]
            ]
          }
        ],
        "rules": [
          "Mercenary",
          "Disciplined"
        ],
        "custom": {
          "Dogs of War": "While this unit has a Hold action token, enemy units locked in combat with it suffer a -1 Accuracy penalty for Melee attacks, against any target. Additionally, the enemy morale lost due to Houndmaster is now doubled when charging."
        },
        "weapons": {
          "Dóry": [
            "10",
            "5",
            "6",
            "Reach (1), Unwieldy (1)"
          ],
          "Hound": [
            "2",
            "3",
            "4",
            "1 attack per Warrior in 1st rank. Only while this unit has a Hold action token. May be used in conjunction with Dóry or Kopís"
          ],
          "Kopís": [
            "4",
            "4",
            "5",
            "Cleaving Blade (3)"
          ]
        }
      },
      {
        "id": "sea-people-raiders",
        "name": "Sea People Raiders",
        "type": "Light Warrior",
        "move": 7,
        "training": 4,
        "points": 16,
        "comps": [
          [
            4,
            5
          ],
          [
            3,
            4
          ]
        ],
        "equip": [
          "Phásganon"
        ],
        "gear": [],
        "body": null,
        "shield": "Shield",
        "opts": [
          {
            "label": "Weapon",
            "kind": "swap",
            "choices": [
              {
                "name": "Phásganon sword",
                "c": 0,
                "w": [
                  "Phásganon"
                ]
              },
              {
                "name": "Énchos spear",
                "w": [
                  "Énchos"
                ],
                "c": 0,
                "gear": []
              }
            ]
          }
        ],
        "chars": [
          {
            "one": [
              [
                "Lead Captain",
                7
              ]
            ]
          },
          {
            "one": [
              [
                "Tribal Leader",
                9
              ],
              [
                "Musician",
                7
              ]
            ]
          }
        ],
        "rules": [
          "Ambush",
          "Surefooted (Marsh, Sand)",
          "Mercenary"
        ],
        "custom": {
          "Backstabbers": "When this unit Charges an enemy unit that has no Hold Action Token, and the target is in Open Order or is charged in its flank or rear, the target gains 1 Break Token on contact. This is in addition to Exposed Flanks."
        },
        "weapons": {
          "Phásganon": [
            "5",
            "5",
            "6",
            "Parrying Blade"
          ],
          "Énchos": [
            "8",
            "5",
            "5",
            ""
          ]
        }
      },
      {
        "id": "thracian-warriors",
        "name": "Thracian Warriors",
        "type": "Light Warrior",
        "move": 7,
        "training": 5,
        "points": 16,
        "comps": [
          [
            3,
            4
          ],
          [
            2,
            5
          ]
        ],
        "equip": [
          "Rhomphaía"
        ],
        "gear": [
          "Sīca"
        ],
        "body": "Light Armor",
        "shield": null,
        "opts": [],
        "chars": [
          {
            "one": [
              [
                "Lead Captain",
                7
              ],
              [
                "Musician",
                7
              ]
            ]
          }
        ],
        "rules": [
          "Surefooted (Stony Plain, Woodland)",
          "Mercenary"
        ],
        "weapons": {
          "Rhomphaía": [
            "6",
            "4",
            "8",
            "Sunder (2)"
          ],
          "Sīca": [
            "1",
            "6",
            "5",
            ""
          ]
        }
      },
      {
        "id": "cretan-archers",
        "name": "Cretan Archers",
        "type": "Light Warrior",
        "move": 7,
        "training": 6,
        "points": 20,
        "comps": [
          [
            4,
            4
          ],
          [
            2,
            5
          ]
        ],
        "equip": [
          "Tóxon"
        ],
        "gear": [
          "Encheirídion"
        ],
        "body": null,
        "shield": "Buckler",
        "opts": [],
        "chars": [
          {
            "one": [
              [
                "Volleymaster",
                11
              ]
            ]
          },
          {
            "one": [
              [
                "Bowmaster",
                13
              ]
            ]
          }
        ],
        "rules": [
          "Mercenary"
        ],
        "weapons": {
          "Tóxon": [
            "24”",
            "6",
            "4",
            "Direct Fire"
          ],
          "Encheirídion": [
            "1",
            "6",
            "5",
            ""
          ]
        }
      },
      {
        "id": "carduchian-tribesmen",
        "name": "Carduchian Tribesmen",
        "type": "Skirmishing Warrior",
        "move": 7,
        "training": 4,
        "points": 31,
        "range": [
          8,
          14
        ],
        "equip": [
          "Aġeġn"
        ],
        "gear": [],
        "body": null,
        "shield": null,
        "opts": [
          {
            "label": "Weapon",
            "kind": "swap",
            "choices": [
              {
                "name": "Aġeġn bow",
                "w": [
                  "Aġeġn"
                ],
                "c": 0,
                "shield": null
              },
              {
                "name": "Nizak javelins, Dašoyn dagger and Shield",
                "w": [
                  "Nizak",
                  "Dašoyn"
                ],
                "c": -8,
                "shield": "Shield"
              },
              {
                "name": "Parsatik sling, Dašoyn dagger and Shield",
                "w": [
                  "Parsatik",
                  "Dašoyn"
                ],
                "c": -3,
                "shield": "Shield"
              }
            ]
          }
        ],
        "chars": [
          {
            "one": [
              [
                "Tribal Leader",
                8
              ],
              [
                "Volleymaster",
                11
              ]
            ]
          }
        ],
        "rules": [
          "Scout",
          "Surefooted (Stony Plain)",
          "Mercenary"
        ],
        "weapons": {
          "Aġeġn": [
            "28”",
            "5",
            "5",
            "Direct Fire, Unwieldy (1), Sunder (1)"
          ],
          "Nizak": [
            "6 / 8”",
            "5",
            "6",
            "Throwing Weapon"
          ],
          "Dašoyn": [
            "1",
            "6",
            "5",
            ""
          ],
          "Parsatik": [
            "28”",
            "5",
            "4",
            "Wide Attack"
          ]
        }
      },
      {
        "id": "dong-son-axemen",
        "name": "Đông Sơn Axemen",
        "type": "Skirmishing Warrior",
        "move": 6,
        "training": 4,
        "points": 17,
        "range": [
          14,
          20
        ],
        "equip": [
          "Rìu Xéo"
        ],
        "gear": [
          "Dao Găm"
        ],
        "body": null,
        "shield": null,
        "opts": [
          {
            "label": "Light Armor",
            "kind": "add",
            "body": "Light Armor",
            "c": 1
          },
          {
            "label": "Qua dagger-axe (replaces Rìu Xéo)",
            "kind": "count",
            "c": 0,
            "w": [
              "Qua"
            ],
            "replaces": "Rìu Xéo",
            "group": "riu",
            "groupCap": 0.5
          },
          {
            "label": "Nỏ crossbow (replaces Rìu Xéo)",
            "kind": "count",
            "c": 8,
            "w": [
              "Nỏ"
            ],
            "replaces": "Rìu Xéo",
            "group": "riu",
            "groupCap": 0.5
          }
        ],
        "chars": [
          {
            "one": [
              [
                "Musician",
                7
              ]
            ]
          },
          {
            "one": [
              [
                "Lead Captain",
                7
              ],
              [
                "Skirmish Captain",
                11
              ]
            ]
          }
        ],
        "rules": [
          "Mixed Unit",
          "Surefooted (Marsh, Woodland)",
          "Mercenary"
        ],
        "weapons": {
          "Rìu Xéo": [
            "3",
            "4",
            "5",
            "Cleaving Blade (4)"
          ],
          "Qua": [
            "7",
            "4",
            "5",
            "Hooking"
          ],
          "Nỏ": [
            "20”",
            "5",
            "5",
            "Direct Fire, Sunder (1), Braced Shot"
          ],
          "Dao Găm": [
            "1",
            "6",
            "5",
            ""
          ]
        }
      },
      {
        "id": "balearic-slingers",
        "name": "Balearic Slingers",
        "type": "Skirmishing Warrior",
        "move": 7,
        "training": 5,
        "points": 27,
        "range": [
          5,
          10
        ],
        "equip": [
          "Funda Longa",
          "Funda Media",
          "Funda Brevis"
        ],
        "gear": [],
        "body": null,
        "shield": null,
        "opts": [],
        "chars": [
          {
            "one": [
              [
                "Tribal Leader",
                9
              ],
              [
                "Bowmaster",
                13
              ]
            ]
          }
        ],
        "rules": [
          "Mercenary"
        ],
        "weapons": {
          "Funda Longa": [
            "30”",
            "5",
            "4",
            "Wide Attack"
          ],
          "Funda Media": [
            "24”",
            "6",
            "4",
            "Wide Attack"
          ],
          "Funda Brevis": [
            "18”",
            "6",
            "5",
            "Wide Attack"
          ]
        }
      },
      {
        "id": "kushite-archers",
        "name": "Pḏtyw",
        "type": "Skirmishing Warrior",
        "desc": "Kushite archers",
        "move": 7,
        "training": 5,
        "points": 27,
        "range": [
          6,
          12
        ],
        "equip": [
          "Pḏt"
        ],
        "gear": [
          "Bꜣgsw"
        ],
        "body": null,
        "shield": null,
        "opts": [],
        "chars": [
          {
            "one": [
              [
                "Bowmaster",
                13
              ]
            ]
          }
        ],
        "rules": [
          "Mercenary"
        ],
        "weapons": {
          "Pḏt": [
            "28”",
            "6",
            "4",
            "Direct Fire, Unwieldy (1)"
          ],
          "Bꜣgsw": [
            "1",
            "6",
            "5",
            ""
          ]
        },
        "cardOnly": true
      },
      {
        "id": "egyptian-spearmen",
        "name": "Mnfꜣt",
        "type": "Warrior",
        "desc": "Egyptian spearmen",
        "move": 6,
        "training": 5,
        "points": 12,
        "comps": [
          [
            4,
            5
          ],
          [
            3,
            5
          ]
        ],
        "equip": [
          "Nỉwy"
        ],
        "gear": [
          "Bꜣgsw"
        ],
        "body": null,
        "shield": "Shield",
        "opts": [
          {
            "label": "Weapon",
            "kind": "swap",
            "choices": [
              {
                "name": "Nỉwy spear",
                "w": [
                  "Nỉwy"
                ],
                "c": 0
              },
              {
                "name": "Ḫpš khopesh",
                "w": [
                  "Ḫpš"
                ],
                "c": 0
              }
            ]
          }
        ],
        "chars": [
          {
            "one": [
              [
                "Lead Captain",
                7
              ]
            ]
          },
          {
            "one": [
              [
                "Standard Bearer",
                11
              ]
            ]
          },
          {
            "one": [
              [
                "Musician",
                7
              ]
            ]
          }
        ],
        "rules": [
          "Mercenary"
        ],
        "weapons": {
          "Nỉwy": [
            "8",
            "5",
            "5",
            "Reach (1)"
          ],
          "Ḫpš": [
            "3",
            "5",
            "5",
            "Sunder (1) against units with a Shield"
          ],
          "Bꜣgsw": [
            "1",
            "6",
            "5",
            ""
          ]
        },
        "cardOnly": true
      },
      {
        "id": "cataphract",
        "name": "Cataphracts",
        "type": "Cavalry",
        "move": 10,
        "training": 6,
        "points": 35,
        "comps": [
          [
            2,
            4
          ],
          [
            2,
            3
          ]
        ],
        "equip": [
          "Contus"
        ],
        "gear": [
          "Spatha"
        ],
        "body": "Heavy Armor",
        "shield": null,
        "opts": [],
        "chars": [
          {
            "one": [
              [
                "Lead Captain",
                13
              ]
            ],
            "req": true
          },
          {
            "one": [
              [
                "Rear Captain",
                11
              ]
            ]
          }
        ],
        "rules": [
          "Feign Charge",
          "Terrify Warriors",
          "Mercenary"
        ],
        "weapons": {
          "Contus": [
            "11",
            "5",
            "6",
            "Reach (1), Unwieldy (2)"
          ],
          "Spatha": [
            "5",
            "6",
            "5",
            ""
          ]
        },
        "barding": "Barding"
      },
      {
        "id": "scythian-archers",
        "name": "Scythian Archers",
        "type": "Skirmishing Cavalry",
        "move": 14,
        "training": 5,
        "points": 35,
        "range": [
          4,
          7
        ],
        "equip": [
          "Θanvar"
        ],
        "gear": [
          "Karəta"
        ],
        "body": "Light Armor",
        "shield": null,
        "opts": [
          {
            "label": "Sidearm",
            "kind": "swap",
            "choices": [
              {
                "name": "Karəta dagger",
                "c": 0,
                "gear": [
                  "Karəta"
                ]
              },
              {
                "name": "Arštaya javelins",
                "w": [
                  "Θanvar",
                  "Arštaya"
                ],
                "c": 1,
                "gear": []
              }
            ]
          },
          {
            "label": "Shield",
            "kind": "add",
            "shield": "Shield",
            "c": 1
          }
        ],
        "chars": [
          {
            "one": [
              [
                "Tribal Leader",
                16
              ],
              [
                "Standard Bearer",
                8
              ]
            ]
          },
          {
            "one": [
              [
                "Birdmaster",
                13
              ]
            ]
          }
        ],
        "rules": [
          "Feign Retreat",
          "Scout",
          "Parthian Shot",
          "Mercenary"
        ],
        "weapons": {
          "Θanvar": [
            "24”",
            "7",
            "4",
            "Recurve Bow, Direct Fire"
          ],
          "Arštaya": [
            "6 / 8”",
            "6",
            "6",
            "Throwing Weapon"
          ],
          "Karəta": [
            "1",
            "6",
            "5",
            ""
          ]
        }
      },
      {
        "id": "numidian-javelineers",
        "name": "Numidian Javelineers",
        "type": "Skirmishing Cavalry",
        "move": 14,
        "training": 5,
        "points": 27,
        "range": [
          5,
          8
        ],
        "equip": [
          "Iaculum Numidicum"
        ],
        "gear": [
          "Culter"
        ],
        "body": null,
        "shield": "Shield",
        "opts": [
          {
            "label": "Light Armor",
            "kind": "add",
            "body": "Light Armor",
            "c": 3
          }
        ],
        "chars": [
          {
            "one": [
              [
                "Lead Captain",
                13
              ],
              [
                "Standard Bearer",
                8
              ]
            ]
          }
        ],
        "rules": [
          "Feign Retreat",
          "Ambush",
          "Mercenary"
        ],
        "weapons": {
          "Iaculum Numidicum": [
            "6 / 8”",
            "7",
            "6",
            "Throwing Weapon"
          ],
          "Culter": [
            "1",
            "6",
            "5",
            ""
          ]
        }
      },
      {
        "id": "nabatean-skirmishers",
        "name": "Arabian Camel Riders",
        "type": "Skirmishing Cavalry",
        "move": 8,
        "training": 5,
        "points": 31,
        "range": [
          2,
          5
        ],
        "equip": [
          "Qaštā"
        ],
        "gear": [
          "Sakkīnā"
        ],
        "body": null,
        "shield": null,
        "opts": [
          {
            "label": "Weapon",
            "kind": "swap",
            "choices": [
              {
                "name": "Qaštā bow",
                "w": [
                  "Qaštā"
                ],
                "c": 0
              },
              {
                "name": "Rumḥā javelins",
                "w": [
                  "Rumḥā"
                ],
                "c": -7
              }
            ]
          },
          {
            "label": "1 additional Rider per Camel",
            "kind": "add",
            "c": 8,
            "crewPlus": 1
          }
        ],
        "chars": [
          {
            "one": [
              [
                "Lord",
                16
              ]
            ]
          }
        ],
        "rules": [
          "Terrify Cavalry",
          "Terrify Chariots",
          "Scout",
          "Surefooted (Sand)",
          "Mercenary"
        ],
        "custom": {
          "Camel Riders": "Each additional Rider on a Camel counts as a model for Army Morale, adding its Training, and adds 1 to Unit Strength."
        },
        "weapons": {
          "Qaštā": [
            "24”",
            "6",
            "4",
            "1 Attack per Rider, plus 1 if unit has Hold Token. Direct Fire. No movement penalty"
          ],
          "Rumḥā": [
            "6 / 8”",
            "5",
            "6",
            "1 Attack per Rider, plus 1. Throwing Weapon"
          ],
          "Sakkīnā": [
            "1",
            "6",
            "5",
            "1 Attack per Rider, plus 1"
          ]
        }
      },
      {
        "id": "assyrian-levy-merc",
        "name": "Ṣāb Šarri",
        "type": "Warrior",
        "desc": "Assyrian levy",
        "move": 6,
        "training": 4,
        "points": 9,
        "comps": [
          [
            4,
            6
          ],
          [
            3,
            5
          ]
        ],
        "equip": [
          "Asmarû"
        ],
        "gear": [
          "Patru"
        ],
        "body": null,
        "shield": null,
        "opts": [
          {
            "label": "Weapon",
            "kind": "swap",
            "choices": [
              {
                "name": "Asmarû spear",
                "w": [
                  "Asmarû"
                ],
                "c": 0
              },
              {
                "name": "Ḫuṭāru club",
                "w": [
                  "Ḫuṭāru"
                ],
                "c": 0
              }
            ]
          },
          {
            "label": "Shield",
            "kind": "add",
            "shield": "Shield",
            "c": 1
          }
        ],
        "chars": [
          {
            "req": true,
            "one": [
              [
                "Lead Captain",
                4
              ],
              [
                "Taskmaster",
                5
              ]
            ]
          }
        ],
        "rules": [
          "Levy",
          "Mercenary"
        ],
        "weapons": {
          "Asmarû": [
            "8",
            "4",
            "6",
            "Reach (1)"
          ],
          "Ḫuṭāru": [
            "3",
            "4",
            "4",
            "Sunder (1)"
          ],
          "Patru": [
            "1",
            "5",
            "5",
            ""
          ]
        },
        "cardOnly": true
      },
      {
        "id": "hastin-merc",
        "name": "Hastin",
        "type": "Elephant",
        "desc": "Indian war elephants",
        "move": 8,
        "training": 6,
        "points": 153,
        "comps": [
          [
            1,
            2
          ]
        ],
        "crew": {
          "mahout": 1,
          "crew": 1
        },
        "equip": [
          "Cāpa",
          "Elephant"
        ],
        "gear": [],
        "body": null,
        "shield": null,
        "opts": [
          {
            "label": "1 Additional Crewman",
            "kind": "add",
            "crewPlus": 1,
            "c": 13
          },
          {
            "label": "Crew weapon",
            "kind": "swap",
            "choices": [
              {
                "name": "Cāpa bow",
                "w": [
                  "Cāpa",
                  "Elephant"
                ],
                "c": 0
              },
              {
                "name": "Kunta spear",
                "w": [
                  "Kunta",
                  "Elephant"
                ],
                "c": 7
              },
              {
                "name": "Tomara javelins",
                "w": [
                  "Tomara",
                  "Elephant"
                ],
                "c": 11
              }
            ]
          }
        ],
        "chars": [
          {
            "one": [
              [
                "Musician",
                13
              ]
            ]
          }
        ],
        "rules": [
          "Terrify Non-Elephant",
          "Mercenary"
        ],
        "weapons": {
          "Cāpa": [
            "24”",
            "6",
            "4",
            "1 attack per Crewman, plus 1. Direct Fire"
          ],
          "Elephant": [
            "10",
            "5",
            "8",
            "1 attack. 2 extra attacks on Charge. Sunder (1)"
          ],
          "Kunta": [
            "5",
            "6",
            "6",
            "1 attack per Crewman"
          ],
          "Tomara": [
            "4 / 8”",
            "6",
            "6",
            "1 attack per Crewman, plus 1 if Shooting. Throwing Weapon"
          ]
        },
        "cardOnly": true
      }
    ]
  },
  "commands": [
    {
      "id": "gods-steward",
      "name": "The God's Steward",
      "short": "Non-Mercenary units gain Frenzy for a round",
      "armies": [
        "sumer"
      ],
      "limit": 1,
      "text": "Until the end of the round, every unit in your army without the Mercenary rule gains Frenzy.",
      "flavor": "The king rules as steward of the city's god, and the god's people fight for him."
    },
    {
      "id": "shields-of-lagash",
      "name": "Shields of Lagash",
      "short": "Shielded units on Hold creep forward each round",
      "armies": [
        "sumer"
      ],
      "limit": 1,
      "text": "Ongoing. At the End of the Round, each friendly unit with a Shield or Heavy Shield that has a Hold Action Token and is not Locked in Combat moves directly forward up to half its Move value, stopping 1” from any enemy unit. It keeps its Hold Action Token. Discard this card as soon as a friendly unit with a Shield or Heavy Shield is Locked in Combat.",
      "flavor": "Behind a wall of shields, the men of Lagash tread down the dead of Umma."
    },
    {
      "id": "battle-net-of-ningirsu",
      "name": "Battle Net of Ningirsu",
      "short": "Enemies in Melee with you cannot leave it",
      "armies": [
        "sumer"
      ],
      "limit": 1,
      "text": "Until the end of the round, enemy units Locked in Combat with your units cannot leave the Melee. They cannot Flee (a unit that would Flee stays Locked in Combat and keeps its Flee Action Token; its controller still loses Army Morale for the failed Break Test, but none in the Fleeing Step), Disengage, or make a Withdraw Combat Move.",
      "flavor": "Ningirsu casts his great net over the men of Umma, and none escape."
    },
    {
      "id": "muriq-tidnim",
      "name": "Muriq-Tidnim",
      "short": "Obstacle, Wall: a forward wall that keeps Scouts and Ambushers away",
      "armies": [
        "sumer"
      ],
      "limit": 1,
      "text": "Obstacle, Wall. Before deployment, place a wall up to 8” long and ½” wide anywhere wholly within 6” of your deployment zone. It does not block lines of fire. Shooting attacks that pass over it treat the target as in at least Light Cover. Enemy units with Scout or Ambush cannot be deployed within 12” of it.",
      "flavor": "Shu-Sin raises the wall that keeps the Amorites away."
    },
    {
      "id": "supplemental-mercenaries",
      "name": "Supplemental Mercenaries",
      "short": "1 mercenary unit per copy",
      "limit": 3,
      "mercs": 1,
      "text": "Your army may include 1 unit from the Supplemental Mercenaries list for each copy of this card in your deck.",
      "note": "For each mercenary unit you take, one copy of this card must be in your 3-card hand.",
      "flavor": "Gold buys soldiers when loyalty runs short."
    },
    {
      "id": "monument",
      "name": "Monument",
      "short": "Obstacle: +2 to Break Tests nearby",
      "limit": 3,
      "text": "Obstacle. Before deployment, place a 2” × 2” Monument in the neutral zone, outside every deployment zone. It is impassable and blocks all lines of fire that pass over it. Your units within 6” of it gain +2 to Break tests.",
      "flavor": "Beneath the gaze of their ancestors, no warrior wants to be the first to run."
    },
    {
      "id": "staggering-impact",
      "name": "Staggering Impact",
      "short": "A big enough charge can strip an enemy Hold token",
      "limit": 3,
      "text": "Play when a friendly unit’s Charge makes contact with an enemy unit that has a Hold Action Token, if your unit’s Unit Strength is equal to or greater than the target’s. Before Collision, Bumps or Break Tokens are resolved, the target takes a Fear Test. If it fails, it loses its Hold Action Token.",
      "flavor": "A line can stand its ground only until the ground itself is pushed back."
    },
    {
      "id": "field-wall",
      "name": "Field Wall",
      "short": "Obstacle: a low wall that gives Light Cover",
      "limit": 1,
      "text": "Obstacle, Wall. Before deployment, place a wall up to 8” long and ½” wide in your deployment zone. It does not block lines of fire. Shooting attacks that pass over it treat the target as in at least Light Cover.",
      "flavor": "Stones cleared from the fields, piled shoulder-high along the boundary."
    },
    {
      "id": "watchtower",
      "name": "Watchtower",
      "short": "Obstacle: keeps enemy deployment away",
      "limit": 3,
      "text": "Obstacle, Flammable. Before deployment, place a 3” × 3” Watchtower in your deployment zone. It is impassable but does not block lines of fire. Shooting attacks that pass over it treat the target as in at least Light Cover. While a Skirmishing Warrior unit is in base contact with it, and no other unit is in base contact with that unit or the Watchtower, no enemy unit may deploy within 18” of the Watchtower. Any player may use this effect.",
      "flavor": "From the tower, no ambush goes unseen."
    },
    {
      "id": "dense-brush",
      "name": "Dense Brush",
      "short": "Obstacle: blocks movement and sight",
      "limit": 3,
      "text": "Obstacle, Flammable. Before deployment, place a 6” × 6” patch of Dense Brush in the neutral zone, outside every deployment zone. It is impassable and blocks all lines of fire that pass over it.",
      "flavor": "Thorn and thicket swallow whole companies from view."
    },
    {
      "id": "rolling-wagons",
      "name": "Rolling Wagons",
      "short": "Obstacle: wagons crash into the enemy line",
      "limit": 1,
      "text": "Obstacle, Flammable. Before deployment, place 3 wagon markers (40 × 60mm) in your deployment zone, facing the enemy board edge, at least 1” apart from each other and from other impassable features. Until released, the wagons are impassable, do not block lines of fire, and shooting attacks that pass over them treat the target as in at least Light Cover. Once per game, at the start of any Activation Phase, release them: each wagon moves directly forward up to 18” until it touches a unit, or reaches anything that would stop or harm a moving Chariot (a wall, impassable terrain, the board edge, a Marsh, Stony Plain or Woodland, the Fossa, Līlia or Caltrops). Sand does not stop it. If it touches an enemy unit, that unit takes a Fear Test and gains a Break Token, then the wagon makes 2 attacks at Accuracy 9, Strength 7 against it (Accuracy 5 if the unit passed the test). The wagon is then removed. A wagon that touches a friendly unit, is stopped as above, or travels 18”, is removed without effect. Wagons are not units: they cannot be targeted or charged, do not generate or lose Army Morale, and take no Order Tokens.",
      "flavor": "The tribesmen massed their carts at the head of the pass, ready to send them crashing into the climbing phalanx."
    },
    {
      "id": "flaming-pigs",
      "name": "Flaming Pigs",
      "short": "Burning pigs panic the enemy, above all Elephants",
      "limit": 1,
      "text": "Flammable. Before deployment, place 4 pig markers (20 × 20mm) in your deployment zone. Once per game, at the start of any Activation Phase, set them alight: each pig moves up to 12” toward the closest enemy unit it has a line of fire to, until it touches a unit or impassable terrain. If it touches an enemy unit, that unit takes a Fear Test and gains 1 Break Token if it fails. Elephant units automatically fail and gain 2 Break Tokens. If it touches a Flammable Obstacle, the Obstacle burns as with Fire Brands. The pig is then removed. A pig that touches a friendly unit, or travels 12”, is removed without effect. Pigs are not units: they cannot be targeted or charged, do not generate or lose Army Morale, and take no Order Tokens. Note: each pig looks in every direction from its center. Only terrain that blocks lines of fire blocks a pig’s; units do not. Each pig runs in a straight line toward the nearest point of the closest enemy unit it can see (if two are equally close, you pick) and stops at the first unit or impassable terrain it touches, so a unit in its path is the one it reaches. A pig that cannot see any enemy unit does not move and is removed without effect.",
      "flavor": "The squealing, burning swine sent the war elephants trampling back through their own lines."
    },
    {
      "id": "fire-brands",
      "name": "Fire Brands",
      "short": "Set fire to chariots, war engines or Flammable Obstacles",
      "limit": 1,
      "text": "Play during the Combat Phase, before any Melee is resolved. Choose one friendly unit. If it is in base contact with an enemy Chariot or Warmachine unit, that unit suffers 1 Hit at Strength 6 per model of the friendly unit in base contact with it (an Open Order unit’s touching models, or a Closed Order unit’s front rank), ignoring Armor from Shields, and gains 2 Break Tokens. These Hits replace the friendly unit’s melee attacks for this Combat Phase. If it is in base contact with a Flammable Obstacle (if more than one, you pick one), that Obstacle burns: it is impassable and blocks all lines of fire until the end of the next round, then is removed. A wagon from Rolling Wagons that has not been released, or an abandoned war engine, is simply removed.",
      "flavor": "Pitch, tow and torches, and a stout arm to throw them."
    },
    {
      "id": "caltrops",
      "name": "Caltrops",
      "short": "Scatter iron spikes in front of a holding unit",
      "limit": 1,
      "text": "Play at the start of the Orders Phase, before any Order Tokens are placed. Choose a friendly Closed Order unit that still has its Hold Action Token from the previous round and is not Locked in Combat. Place a strip of caltrops 1” deep along that unit’s front edge, as wide as its tray. A Cavalry, Chariot or Elephant unit that moves into the strip, including during a Charge, loses the +1 Strength from its Charge Action Token that round, and each of its models in contact with the strip (a Closed Order unit’s front rank, or every model of an Open Order unit) suffers 1 Hit at Strength 4. Other units treat the strip as Difficult Terrain. The caltrops stay for the rest of the game.",
      "flavor": "Four iron points, and however it falls, one stands upright."
    },
    {
      "id": "bribed-mercenaries",
      "name": "Bribed Mercenaries",
      "short": "An enemy Mercenary unit sits out the round",
      "limit": 1,
      "text": "Play at the start of the Activation Phase. Choose an enemy unit with the Mercenary special rule. Until the end of the round, it cannot move, shoot, or Rally, and it makes no melee attacks (and so causes no Collision Hits). You lose Army Morale equal to 10% of your Starting Army Morale, rounded up.",
      "flavor": "They were paid to fight. Now they are paid to watch."
    },
    {
      "id": "disengage",
      "name": "Disengage",
      "short": "A unit in combat pulls back and fights on elsewhere",
      "limit": 1,
      "text": "Play at the start of the activation of a friendly unit that is Locked in Combat. It moves directly backwards up to 2” (Open Order: each model moves up to 2” directly away from the closest enemy model it touches), as far as it can end clear of every unit, without moving into base contact with any enemy unit, and is no longer Locked in Combat. It then continues its activation as normal, but may not Charge this round.",
      "flavor": "Step back together. Shields up. Not one man turns his back."
    },
    {
      "id": "single-combat",
      "name": "Single Combat",
      "short": "A champion's challenge: accept the duel or lose Army Morale",
      "limit": 2,
      "text": "Play at the start of the Combat Phase. Choose a friendly unit that is Locked in Combat and includes a Special Character, and an enemy unit with a Special Character that it is Locked in Combat with. The opponent may accept or refuse the challenge. If accepted, each player rolls 1d6 and adds their chosen unit's Training: the winner's unit gains +1 Accuracy with melee attacks until the end of the round and the loser's unit gains a Break Token. On a tie, nothing happens. If refused, the opponent loses Army Morale equal to twice their unit's Training.",
      "flavor": "A champion steps out of the line and calls for the best of the enemy."
    },
    {
      "id": "war-hymn",
      "name": "War Hymn",
      "short": "Advancing units steady themselves with song",
      "limit": 1,
      "text": "Play at the start of the Activation Phase. Until the end of the round, friendly Closed Order units that make a Standard Move or Charge this round gain +1 to Break Tests and Fear Tests.",
      "flavor": "The hymn rolled down the line, and with it the men went forward in step."
    },
    {
      "id": "night-march",
      "name": "Night March",
      "short": "Armies meet in half-light; shooting is short-ranged",
      "limit": 1,
      "text": "Play before deployment. Until the end of the first round, Shooting attacks may not target a unit more than 12” away.",
      "flavor": "They marched through the dark, and dawn found them already upon the enemy."
    },
    {
      "id": "raid-the-baggage",
      "name": "Raid the Baggage",
      "short": "Break through to the enemy’s camp for a morale blow",
      "limit": 1,
      "text": "Play when a friendly unit without a Flee Action Token ends its move touching the enemy’s Friendly board edge. The enemy loses Army Morale equal to 10% of its Starting Army Morale, rounded up.",
      "flavor": "While the battle hung in the balance, the horsemen were already among the wagons."
    },
    {
      "id": "favorable-omens",
      "name": "Favorable Omens",
      "short": "Reroll 1s for Initiative until the omens turn",
      "limit": 1,
      "text": "Play at the start of the game. Whenever you roll a 1 for Initiative, you may reroll it. If the reroll is also a 1, the omens turn against you: this card ends. The Eclipse also ends it.",
      "flavor": "The priest read the entrails and smiled."
    },
    {
      "id": "downpour",
      "name": "Downpour",
      "short": "Weather: rain spoils shooting and mires chariots",
      "limit": 1,
      "text": "Weather. Play during the End of the Round Phase of a round in which you had the Initiative. During the next round, all Shooting attacks suffer -1 Accuracy, Direct Fire has no effect, and Chariot units treat the whole battlefield as Difficult Terrain (no Hold or Charge bonuses; this does not limit their Move).",
      "flavor": "The sky opened, the bowstrings went slack, and the chariot wheels sank to the axles."
    },
    {
      "id": "sandstorm",
      "name": "Sandstorm",
      "short": "Weather: blinding sand limits sight and charges to 12”",
      "limit": 1,
      "text": "Weather. Play during the End of the Round Phase of a round in which you had the Initiative. During the next round, no unit may trace a line of fire to, or declare a Charge against, a unit more than 12” away. At the end of each unit’s activation, if it is within 12” of Sand terrain and did not take the Hold action, it suffers 1 Hit at Strength 4.",
      "flavor": "The wind rose off the desert, and the enemy line vanished behind a wall of sand."
    },
    {
      "id": "scorching-heat",
      "name": "Scorching Heat",
      "short": "Weather: armored units that exert themselves lose heart",
      "limit": 1,
      "text": "Weather. Play during the End of the Round Phase of a round in which you had the Initiative. During the next round, each time a unit Runs, Flees, or Charges, its controlling player loses Army Morale equal to the unit’s Armor Value, not counting bonuses from its unit type (such as the Toughness of Cavalry). Elephants count as Armor Value 1.",
      "flavor": "By noon the bronze was too hot to touch, and men fell in the ranks without a wound."
    },
    {
      "id": "crumbled-ruins",
      "name": "Crumbled Ruins",
      "short": "Terrain: a patch of Stony Plain",
      "limit": 3,
      "text": "Before deployment, place 6” × 6” Crumbled Ruins in the neutral zone, outside every deployment zone. They follow the rules for a Stony Plain, and units in them have Light Cover.",
      "flavor": "The bones of an older city trip the living."
    },
    {
      "id": "flooded-field",
      "name": "Flooded Field",
      "short": "Terrain: a patch of Marsh",
      "limit": 3,
      "text": "Before deployment, place a 6” × 6” Flooded Field in the neutral zone, outside every deployment zone. It follows the rules for a Marsh.",
      "flavor": "Broken dikes turn the farmland into a mire."
    },
    {
      "id": "sappers",
      "name": "Sappers",
      "short": "Cancel an enemy Obstacle card",
      "limit": 3,
      "text": "Play when an opponent plays an Obstacle Command card. Lose Army Morale equal to 10% of your Starting Army Morale, rounded up. That card is cancelled and its Obstacle is not placed.",
      "flavor": "Before the wall is raised, the diggers have already undone it."
    },
    {
      "id": "feigned-flight",
      "name": "Feigned Flight",
      "short": "2 Light or Skirmishing Cavalry gain Feign Retreat",
      "limit": 3,
      "text": "Until the end of the round, up to two of your Light Cavalry or Skirmishing Cavalry units gain Feign Retreat.",
      "flavor": "The horsemen wheel away as if beaten, and the foolish give chase."
    },
    {
      "id": "hammer-and-anvil",
      "name": "Hammer and Anvil",
      "short": "Cavalry and chariots strike pinned enemies as if in the flank",
      "limit": 3,
      "text": "Until the end of the round, when a friendly Closed Order Cavalry or Chariot unit charges an enemy unit that is already Locked in Combat with another friendly unit, the charge counts as a charge to the enemy’s flank, whichever arc the attacker is in. The enemy gains Break Tokens from Exposed Flanks and loses its Collision bonus Hits.",
      "flavor": "The phalanx held them fast; the Companions struck like a hammer on the anvil."
    },
    {
      "id": "flaming-ammunition",
      "name": "Flaming Ammunition",
      "short": "Fire arrows and bolts that panic animals and burn obstacles",
      "limit": 1,
      "text": "Cannot be played during Downpour. Play when a friendly unit with a Direct Fire or Piercing Shot weapon activates. Until the end of the round, that weapon loses Direct Fire and Piercing Shot, but each Hit that causes damage gives the target 1 extra Break Token, and a Cavalry, Chariot or Elephant unit that takes a Hit from it must take a Fear Test, gaining another Break Token if it fails. The unit may instead target a Flammable Obstacle or an abandoned enemy war engine within range, line of fire and Firing Angle (blocked as for any shot, by terrain that blocks lines of fire, any Closed Order unit, and friendly units unless it uses Volley): roll no dice and ignore Cover; the Obstacle burns as with Fire Brands, and the war engine is removed. This is the unit’s shot for the round.",
      "flavor": "Pitch-soaked bolts arced over the walls like falling stars."
    },
    {
      "id": "trumpeting-charge",
      "name": "Trumpeting Charge",
      "short": "A charging elephant terrifies every enemy near its target",
      "limit": 1,
      "text": "Play when a friendly Elephant unit declares a Charge. Before it moves, the target and every other enemy unit within 6” of the target take a Fear Test. Each unit that fails gains a Break Token and loses its Hold Action Token.",
      "flavor": "The beasts raised their trunks and screamed, and the line before them wavered."
    },
    {
      "id": "bodyguard",
      "name": "Bodyguard",
      "short": "A Training 7+ foot unit gains Guard",
      "limit": 3,
      "text": "Until the end of the round, one of your Warrior, Light Warrior or Skirmishing Warrior units with base Training 7 or higher, and without Retinue in its name, gains the Guard special rule.",
      "flavor": "The best men stand closest to their general, ready to step in front of any blow."
    },
    {
      "id": "mass-volley",
      "name": "Mass Volley",
      "short": "A ranged unit gains Volley",
      "limit": 3,
      "text": "Until the end of the round, one of your units with a ranged weapon, except a Warmachine, gains the Volley special rule.",
      "flavor": "Every bow on the line looses at once, and the sky goes dark."
    },
    {
      "id": "hold-the-line",
      "name": "Hold the Line",
      "short": "Closed Order units gain Disciplined",
      "limit": 3,
      "text": "Until the end of the round, all of your Closed Order units gain the Disciplined special rule.",
      "flavor": "Not one step back."
    },
    {
      "id": "local-guides",
      "name": "Local Guides",
      "short": "2 foot units gain Surefooted",
      "limit": 3,
      "text": "Until the end of the round, up to two of your Warrior, Light Warrior or Skirmishing Warrior units gain the Surefooted special rule.",
      "flavor": "A shepherd who knows every goat track is worth a hundred spears."
    },
    {
      "id": "hidden-ravine",
      "name": "Hidden Ravine",
      "short": "A light foot unit gains Ambush",
      "limit": 3,
      "text": "Play during deployment, before Byes are counted. One Light Warrior or Skirmishing Warrior unit gains the Ambush special rule.",
      "flavor": "The ground falls away where no one expects it, and men are waiting there."
    },
    {
      "id": "last-stand",
      "name": "Last Stand",
      "short": "All your units gain Suicidal",
      "limit": 1,
      "text": "Until the end of the round, all of your units gain the Suicidal special rule.",
      "flavor": "There is no line of retreat. Every man knows it."
    },
    {
      "id": "vanguard",
      "name": "Vanguard",
      "short": "A light unit gains Scout",
      "limit": 3,
      "text": "Play during deployment, before Byes are counted. One Light Warrior, Skirmishing Warrior, Light Cavalry or Skirmishing Cavalry unit gains the Scout special rule.",
      "flavor": "Sent ahead at dawn, they hold the ground before the army arrives."
    },
    {
      "id": "the-eclipse",
      "name": "The Eclipse",
      "short": "Weather: Initiative bonuses become penalties, Retinues may falter",
      "limit": 1,
      "text": "Weather. Play during the End of the Round Phase of a round in which you had the Initiative. During the next round, every bonus to Initiative, including bonuses from cards played later, becomes a penalty of the same size; penalties are unaffected. Any Favorable Omens card in play ends. At the start of the next round, before Initiative is rolled, every Retinue unit on the battlefield, friendly and enemy, takes a Fear Test. A unit that fails cannot use the abilities of its Retinue Special Characters until the end of the round (no Commander orders or Army Musician choice, and it does not count for cards that require that Special Character), though their Initiative penalty still applies.",
      "flavor": "The sun went dark at midday, and both armies lowered their weapons in fear."
    },
    {
      "id": "rally-to-the-standard",
      "name": "Rally to the Standard",
      "short": "Army Standard Bearer: easier Rallying nearby",
      "limit": 1,
      "text": "Requires your Army Standard Bearer's unit to be on the battlefield and not Fleeing. This round, your units within 12” of it gain +2 to Rally tests, and Mercenary and Levy units within 12” of it may be Rallied by any of your units (except during Mass Panic, which only a Noble can lift). Elephant units are not affected.",
      "flavor": "Where the banner stands, the army stands."
    },
    {
      "id": "follow-the-eagle",
      "name": "Follow the Eagle",
      "short": "Ongoing, Army Standard Bearer: better Charges nearby",
      "limit": 1,
      "text": "Ongoing. Requires your Army Standard Bearer's unit to be on the battlefield and not Fleeing. Your units within 12” of it that declare a Charge gain +1 Move, and lose no Army Morale if the Charge fails. Discard this card at the end of the round in which one of your units declares a Charge.",
      "flavor": "“Leap down, soldiers, unless you wish to betray the eagle to the enemy!”"
    },
    {
      "id": "sound-the-advance",
      "name": "Sound the Advance",
      "short": "Ongoing, Army Musician: +1 Move nearby",
      "limit": 1,
      "text": "Ongoing. Requires your Army Musician's unit to be on the battlefield and not Fleeing. Your units within 18” of it, except Chariots and Elephants, gain +1 Move. Discard this card as soon as one of your units is charged.",
      "flavor": "Horns and drums carry the line forward step by step."
    },
    {
      "id": "sound-the-recall",
      "name": "Sound the Recall",
      "short": "Army Musician: Withdraw from lost Melees",
      "limit": 1,
      "text": "Requires your Army Musician's unit to be on the battlefield and not Fleeing. During this round's Resolution Step, your units within 30” of it may Withdraw from combat even if they lost the Melee: after the winner’s Combat Move, each moves up to 2” (straight back, or directly away from the enemy for Open Order).",
      "flavor": "At the signal, the line steps back as one, and the enemy is left holding empty ground."
    },
    {
      "id": "din-of-battle",
      "name": "Din of Battle",
      "short": "Ongoing, Army Musician: blocks enemy Special Moves",
      "limit": 1,
      "text": "Ongoing. Requires your Army Musician's unit to be on the battlefield and not Fleeing. Enemy Commander and Musician Special Moves cannot be made by units within 12” of your Army Musician's unit. Discard this card when your Army Musician's unit becomes Locked in Combat.",
      "flavor": "No order can be heard over the roar of the horns."
    },
    {
      "id": "cut-them-down",
      "name": "Cut Them Down",
      "short": "2 Cleaving Blade units: +1 Accuracy on a Charge vs Armor 1 or less",
      "limit": 2,
      "text": "Play at the start of the Combat Phase. Choose 2 friendly units within 3” of each other that use a Cleaving Blade weapon. Until the end of the round, while a chosen unit has a Charge Action Token, its Cleaving Blade attacks gain +1 Accuracy against enemy units with Armor 1 or less.",
      "flavor": "Against bare skin and wicker, a heavy blade does not need finesse."
    },
    {
      "id": "riposte",
      "name": "Riposte",
      "short": "2 Parrying Blade units strike back for each save on Hold",
      "limit": 2,
      "text": "Play at the start of the Combat Phase. Choose 2 friendly units within 3” of each other that use a Parrying Blade weapon. Until the end of the round, while a chosen unit has a Hold Action Token, place a die on this card for each successful Armor Save it makes in Melee, up to 1 per model in its front rank (track each unit separately). Saves made before the unit strikes add that many attacks to its Parrying Blade strike, at its own Length. Saves made after it strike once more at the end of the Melee, alongside Collision Hits. These attacks use the Parrying Blade's profile and go to the unit's chosen target (or the first enemy it touches); a unit that never struck with its Parrying Blade makes all of them at the end of the Melee.",
      "flavor": "Turn the blow, then answer it."
    },
    {
      "id": "close-the-distance",
      "name": "Close the Distance",
      "short": "2 Thrusting Blade units: +2 Length on a Charge",
      "limit": 2,
      "text": "Play at the start of the Combat Phase. Choose 2 friendly units within 3” of each other that use a Thrusting Blade weapon. Until the end of the round, while a chosen unit has a Charge Action Token, its Thrusting Blade weapon gains +2 Length.",
      "flavor": "Get inside the spear points, and the short sword does the rest."
    },
    {
      "id": "mark-the-officers",
      "name": "Mark the Officers",
      "short": "2 Direct Fire units: +1 Accuracy vs units with leaders",
      "limit": 2,
      "text": "Play during the Activation Phase. Choose 2 friendly units within 3” of each other that use a Direct Fire weapon. Until the end of the round, their Shooting attacks with Direct Fire weapons gain +1 Accuracy against enemy units that include a Lord, Commander, Army Standard Bearer, Army Musician, Standard Bearer or Musician, or that have the Tactician special rule.",
      "flavor": "Aim for the crest and the standard. The rest will follow."
    },
    {
      "id": "bruising-stones",
      "name": "Helm-Splitters",
      "short": "2 Wide Attack units: Sunder (2) at Close Range",
      "limit": 2,
      "text": "Play during the Activation Phase. Choose 2 friendly units within 3” of each other that use a Wide Attack weapon. Until the end of the round, their Shooting attacks with Wide Attack weapons gain Sunder (2) against targets at Close Range.",
      "flavor": "Close enough to see the crest, close enough to split it."
    },
    {
      "id": "set-the-spears",
      "name": "Impenetrable Formation",
      "short": "2 Reach units on Hold: +1 Armor in Melee, rear ranks push",
      "limit": 2,
      "text": "Play at the start of the Combat Phase. Choose 2 friendly units within 3” of each other that use a Reach weapon. Until the end of the round, while a chosen unit has a Hold Action Token, it gains +1 Armor against Melee attacks, but only its front rank attacks with its Reach weapon; its other full ranks add Collision Hits as normal.",
      "flavor": "Points low, feet set, shoulders to the backs of the men in front."
    },
    {
      "id": "storm-of-javelins",
      "name": "Thundering Barrage",
      "short": "2 Throwing Weapon units on Hold: Volley and +1 Suppression",
      "limit": 2,
      "text": "Play during the Activation Phase. Choose 2 friendly units within 3” of each other that use a Throwing Weapon. Until the end of the round, if a chosen unit takes the Hold action, it may use Volley with its Throwing Weapon, and each Hit from its Throwing Weapon Shooting attacks causes +1 Suppression.",
      "flavor": "Not one throw but a hundred, all at once, from men who have waited for the order."
    },
    {
      "id": "change-of-orders",
      "name": "Change of Orders",
      "short": "Commander: swap two Order Tokens",
      "limit": 1,
      "text": "Requires your Commander's unit to be on the battlefield and not Fleeing. Play at the end of the Orders Phase. Swap the Order Tokens of two of your units within 12” of your Commander's unit.",
      "flavor": "A rider gallops down the line with new instructions."
    },
    {
      "id": "lead-from-the-front",
      "name": "Lead from the Front",
      "short": "Commander: its unit fights harder",
      "limit": 1,
      "text": "Requires your Commander's unit to be on the battlefield and not Fleeing. This round, your Commander's unit gains +1 Strength with melee weapons and Terrify All. If that unit loses a Melee this round, you lose Army Morale equal to twice the Commander's base Training.",
      "flavor": "When the general draws his sword and wades in, no one wants to stand against him."
    },
    {
      "id": "the-colors-must-not-fall",
      "name": "The Colors Must Not Fall",
      "short": "Chosen banner units shrug off Break and Flee",
      "limit": 1,
      "text": "Play at the start of the Morale Phase. Choose any number of your units with a Standard Bearer or Army Standard Bearer. Each chosen unit removes all of its Break and Flee Tokens, then suffers 1 Damage. This Damage has no save, and costs Army Morale if the unit enters a lower Health category.",
      "flavor": "Men who would have run turn back to die beside their banner."
    },
    {
      "id": "spy",
      "name": "Spy",
      "short": "See 2 of their unpicked cards",
      "limit": 1,
      "text": "Play before deployment. Your opponent reveals 2 of the Command cards they did not pick, at random.",
      "flavor": "A merchant from the enemy camp sells more than wine."
    },
    {
      "id": "blot-out-the-sun",
      "name": "Blot Out the Sun",
      "short": "+1 Suppression on long-range volleys",
      "armies": [
        "persia"
      ],
      "limit": 1,
      "text": "Until the end of the round, ranged attacks made with Volley fire, or against targets beyond half the weapon's printed range, add +1 to Suppression.",
      "flavor": "So many arrows fly that the sky darkens over the enemy line."
    },
    {
      "id": "all-of-mankind",
      "name": "All of Mankind",
      "short": "+1 Initiative per Mercenary unit",
      "armies": [
        "persia"
      ],
      "limit": 1,
      "text": "This round, add +1 to your Initiative roll for each unit with the Mercenary rule you have on the battlefield, including Hastin taken through King of Kings.",
      "flavor": "Every nation under heaven marches beneath the Great King's banner."
    },
    {
      "id": "scythicon-poison",
      "name": "Scythicon Poison",
      "short": "Scythian arrows drain Army Morale",
      "armies": [
        "persia"
      ],
      "limit": 1,
      "text": "Choose up to 2 friendly Sakā or Scythian Archers units. Until the end of the round, they attack at -1 Strength, and their base Suppression is equal to the target's Training value instead of 1.",
      "flavor": "Steppe archers dip their arrows in rot and venom, so even a scratch spreads terror."
    },
    {
      "id": "prepared-ground",
      "name": "Prepared Ground",
      "short": "Terrain: cancels the Major Terrain",
      "armies": [
        "persia"
      ],
      "limit": 1,
      "text": "Before deployment, place a 12” × 12” area of Prepared Ground anywhere on the battlefield. It may overlap the Major Terrain. Within it, the Major Terrain, and any terrain that follows the rules for a Major Terrain type (such as Flooded Field), has no effect. Obstacles are unaffected.",
      "flavor": "Darius's laborers scrape the plain flat for the scythed chariots."
    },
    {
      "id": "persian-mercenaries",
      "name": "King of Kings",
      "short": "2 mercenaries from the Persian list",
      "armies": [
        "persia"
      ],
      "limit": 1,
      "mercs": 2,
      "mercUnits": [
        "nabatean-skirmishers",
        "greek-hoplites",
        "scythian-archers",
        "cretan-archers",
        "kushite-archers",
        "egyptian-spearmen",
        "assyrian-levy-merc",
        "hastin-merc"
      ],
      "text": "Your army may include 2 units chosen from Arabian Camel Riders, Greek Hoplites, Scythian Archers and Cretan Archers from the Supplemental Mercenaries list, Pḏtyw (Kushite archers) from the Kingdom of Kush list, Mnfꜣt (Egyptian spearmen) from the Dynastic Egypt list, Ṣāb Šarri (Assyrian levy) from the Neo-Assyrian Empire list and Hastin (Indian war elephants) from the Mauryan Empire list. Units taken this way have the Mercenary rule.",
      "note": "If you take a mercenary unit through this card, this card must be one of the 3 cards in your hand.",
      "flavor": "Conquered kings send their warriors to serve the throne."
    },
    {
      "id": "chariots-of-the-storm-god",
      "name": "Chariots of the Storm God",
      "short": "Your Chariots gain +1 Accuracy",
      "armies": [
        "hittite"
      ],
      "limit": 1,
      "text": "Until the end of the round, all your Chariot units gain +1 Accuracy.",
      "flavor": "Like the Storm God's bulls, the chariots thunder across the field."
    },
    {
      "id": "kadesh-ambush",
      "name": "Kadesh Ambush",
      "short": "A Chariot unit gains Scout",
      "armies": [
        "hittite"
      ],
      "limit": 1,
      "text": "Play during deployment, before Byes are counted. One Chariot unit gains the Scout special rule.",
      "flavor": "Hidden behind the city, the chariots fall upon the enemy's flank."
    },
    {
      "id": "crossing-the-orontes",
      "name": "Crossing the Orontes",
      "short": "Treat Marsh as Difficult Terrain",
      "armies": [
        "hittite"
      ],
      "limit": 1,
      "text": "Until the end of the round, units in your army without the Mercenary rule treat Marsh terrain, and terrain that follows the Marsh rules, as Difficult Terrain only.",
      "flavor": "The river runs low in summer, and the chariots know the ford."
    },
    {
      "id": "thousand-gods-of-hatti",
      "name": "The Thousand Gods of Hatti",
      "short": "Buffs units near a Mešedi Retinue",
      "armies": [
        "hittite"
      ],
      "limit": 1,
      "text": "Until the end of the round, units within 18” of a Mešedi Retinue when this card is played gain the following. Giš.Ban Arzawa, Šukur.Tur Kaška and Anše.Kur.Ra Mittanni: +1 Move and Aim. Levy units: automatically pass their next Break test this round. Karaš Ḫatti, Giš.Ban Ḫatti, Šukur.Tur Ḫatti, Anše.Kur.Ra Ḫatti and Mešedi: +1 Strength with melee weapons, and Frenzy. The Mešedi Retinue does not gain these bonuses itself.",
      "flavor": "Sworn before the gods of Hatti, vassal and native fight as one."
    },
    {
      "id": "golden-spearmen",
      "name": "The Golden Spearmen",
      "short": "A Mešedi unit at Half Strength keeps its models",
      "armies": [
        "hittite"
      ],
      "limit": 1,
      "text": "Play when a Mešedi or Mešedi Retinue unit enters Half Strength. It removes no models and gains no Break Tokens for entering it. It still suffers the Half Strength penalties.",
      "flavor": "The Šukur.Guškin, the king's second guard, step into the gaps around him."
    },
    {
      "id": "triplex-acies",
      "name": "Triplex Aciēs",
      "short": "Heal a unit and remove Break Tokens",
      "armies": [
        "rome"
      ],
      "limit": 1,
      "text": "Play on a Closed Order unit, even one Locked in Combat. It recovers Health equal to a third of its starting Health (rounded down) and removes 2 Break Tokens. If this lifts it into a better Health category, it takes that category’s penalties instead, removing Penalty tokens to match, and you regain 25% of its Contribution for each category it moves up. Removed models do not return.",
      "flavor": "Fresh men step forward as the weary front rank falls back."
    },
    {
      "id": "impetus",
      "name": "Impetus",
      "short": "Stronger Iacite Pīla throws",
      "armies": [
        "rome"
      ],
      "limit": 1,
      "text": "Until the end of the round, units using Iacite Pīla ignore its -2 Accuracy and add +1 to Suppression.",
      "flavor": "A storm of pila breaks the enemy's shields before the swords go in."
    },
    {
      "id": "fulcum",
      "name": "Fulcum",
      "short": "Testūdō units gain Phalanx",
      "armies": [
        "rome"
      ],
      "limit": 1,
      "text": "Until the end of the round, all units with Testūdō are treated as having the Phalanx special rule. They may also use their Pīlum in Melee as described in Testūdō (Length 6, -1 Strength, no Sunder), even if they did not take the Hold action.",
      "flavor": "Shields locked edge to edge, the cohort becomes a wall."
    },
    {
      "id": "fossa",
      "name": "Fossa",
      "short": "Obstacle: a trench to guard a flank",
      "armies": [
        "rome"
      ],
      "limit": 1,
      "text": "Obstacle. Before deployment, place a trench up to 12” long and 1” wide that starts in your deployment zone (only one end needs to be in it; the rest may run out of it). It is not a Wall. Cavalry, Chariots, Elephants and Warmachines cannot cross it. Other units cross it at half their Move Allowance. A Charge that crosses it is broken: the charging unit gains no +1 Strength from its Charge Action Token, causes no Collision, and cannot use weapons that may only be used on the Charge. A Charge may end on the trench (this counts as crossing it), but no other move may. Use a flat strip for the trench so units can stand on it.",
      "flavor": "Caesar's spades guard the flanks better than any cohort."
    },
    {
      "id": "lilia",
      "name": "Līlia",
      "short": "Obstacle: pit traps for mounted units",
      "armies": [
        "rome"
      ],
      "limit": 1,
      "text": "Obstacle. Before deployment, place two 3” × 3” Līlia markers anywhere wholly within 6” of your deployment zone. A Cavalry, Chariot or Elephant unit that moves into one suffers 1 hit at Strength 5 per model and gains a Break Token. Warrior units treat it as Difficult Terrain.",
      "flavor": "The 'lilies' bloom with sharpened stakes."
    },
    {
      "id": "numeri",
      "name": "Numerī",
      "short": "2 mercenaries from the Roman list",
      "armies": [
        "rome"
      ],
      "limit": 1,
      "mercs": 2,
      "mercUnits": [
        "cataphract",
        "numidian-javelineers",
        "nabatean-skirmishers",
        "thracian-warriors"
      ],
      "text": "Your army may include 2 units from the Supplemental Mercenaries list, chosen from Cataphracts, Numidian Javelineers, Arabian Camel Riders and Thracian Warriors.",
      "note": "If you take a mercenary unit through this card, this card must be one of the 3 cards in your hand.",
      "flavor": "Bands from the frontiers fight for Rome's pay and favor."
    },
    {
      "id": "flower-war",
      "name": "Flower War",
      "short": "Regain Army Morale for kills",
      "armies": [
        "aztec"
      ],
      "limit": 1,
      "text": "Regain 2 Army Morale for each model in each enemy unit destroyed so far, counting the models it started the game with. You can't regain more than 25% of your Starting Army Morale.",
      "flavor": "Every captive taken rekindles the warriors' fervor."
    },
    {
      "id": "blood-for-huitzilopochtli",
      "name": "Blood for Huītzilōpōchtli",
      "short": "Frenzy for units near Shamans",
      "armies": [
        "aztec"
      ],
      "limit": 1,
      "text": "Until the end of the round, units within 8” of a Shaman gain Frenzy, and each unit with a Shaman gains +1 Strength with melee weapons.",
      "flavor": "Priests drive the warriors on, promising hearts for the war god."
    },
    {
      "id": "death-whistle",
      "name": "Death Whistle",
      "short": "Fear Test that strips Hold tokens",
      "armies": [
        "aztec"
      ],
      "limit": 1,
      "text": "Enemy units within 24” of a unit with a Shaman or Army Musician take a Fear Test at -1. Units that fail lose their Hold Action Token.",
      "flavor": "A shriek like the cry of the dead rises from the Aztec ranks."
    },
    {
      "id": "chinampas",
      "name": "Chinampas",
      "short": "Terrain: Marsh the Aztecs ignore",
      "armies": [
        "aztec"
      ],
      "limit": 1,
      "text": "Before deployment, place a 6” × 6” area of Chinampas in the neutral zone, outside every deployment zone. It follows the rules for a Marsh, but units in your army without the Mercenary rule ignore its effects.",
      "flavor": "Canals and floating gardens swallow the invader; the Mexica know every path."
    },
    {
      "id": "the-hot-gates",
      "name": "The Hot Gates",
      "short": "A foot unit gains Feign Retreat or Disengages",
      "armies": [
        "greek"
      ],
      "limit": 1,
      "text": "Choose one friendly Warrior, Light Warrior or Skirmishing Warrior unit and one effect. Feign Retreat: until the end of the round, it gains Feign Retreat and +1 Move (+2 Move if it has Phalanx). Disengage: if it is Locked in Combat, play this card at the start of its activation; it moves directly backwards up to 2” (Open Order: each model moves up to 2” away), without moving into base contact with any enemy unit, and is no longer Locked in Combat. It then continues its activation as normal, but may not Charge this round.",
      "flavor": "The Spartans turn as if to flee, then fall upon the Persians who follow."
    },
    {
      "id": "othismos",
      "name": "Othismos",
      "short": "Charging Phalanxes count as Holding",
      "armies": [
        "greek"
      ],
      "limit": 1,
      "text": "Until the end of the round, Phalanx units with a Charge Action Token also count as having a Hold Action Token.",
      "flavor": "Shield presses on shield as the phalanx drives forward."
    },
    {
      "id": "in-the-shade",
      "name": "In the Shade",
      "short": "Ongoing: Phalanx units resist Suppression",
      "armies": [
        "greek"
      ],
      "limit": 1,
      "text": "Ongoing. Phalanx units you control subtract 1 from Suppression. Discard this card when a Phalanx unit you control fails a Break test or is destroyed. Covers every unit with the Phalanx rule, even while it is negated.",
      "flavor": "Let their arrows hide the sun; we will fight in the shade."
    },
    {
      "id": "embolon",
      "name": "Émbolon",
      "short": "Charging cavalry count double Unit Strength",
      "armies": [
        "alexander"
      ],
      "limit": 1,
      "text": "Until the end of the round, friendly Closed Order Cavalry and Chariot units that Charge count double their Unit Strength for Terrify and for Bumping.",
      "flavor": "The Companions drove into the gap point first, like the head of a spear."
    },
    {
      "id": "lord-of-asia",
      "name": "Lord of Asia",
      "short": "2 mercenaries who fight as Macedonians",
      "armies": [
        "alexander"
      ],
      "limit": 1,
      "mercs": 2,
      "mercUnits": [
        "greek-hoplites",
        "scythian-archers",
        "cataphract"
      ],
      "dropMercenary": true,
      "text": "Your army may include 2 units from the Supplemental Mercenaries list, chosen from Greek Hoplites, Scythian Archers (the Dahae horse archers) and Cataphracts. Units taken through this card do not have the Mercenary rule.",
      "note": "If you take a mercenary unit through this card, this card must be one of the 3 cards in your hand.",
      "flavor": "At Susa the conquerors married the conquered, and the peoples of Asia marched under one king."
    },
    {
      "id": "oblique-advance",
      "name": "Oblique Advance",
      "short": "Shift your Closed Order line sideways before battle",
      "armies": [
        "alexander"
      ],
      "limit": 1,
      "text": "Play after deployment, before the first round. Each friendly Closed Order unit may move up to 3” directly left or right, without turning.",
      "flavor": "Alexander edged his line ever to the right, off the ground the Persians had leveled for their chariots."
    },
    {
      "id": "aristanders-eagle",
      "name": "Aristander's Eagle",
      "short": "Units near your Commanders shed a Break Token",
      "armies": [
        "alexander"
      ],
      "limit": 1,
      "text": "Play at the start of a round. Each friendly unit within 18” of one of your Commanders removes 1 Break Token.",
      "flavor": "The seer rode along the line in white, pointing to the eagle that flew above the king toward the enemy."
    },
    {
      "id": "ipsus",
      "name": "Ipsus",
      "short": "Ongoing: an elephant screen keeps enemy horse away",
      "armies": [
        "alexander"
      ],
      "limit": 1,
      "text": "Ongoing. Choose a friendly Elephant unit. Enemy Cavalry and Chariot units cannot end a move within 6” of it unless they Charge it. Discard this card if that unit is destroyed or Flees.",
      "flavor": "Seleucus set his elephants across the field, and Demetrius's horsemen could not ride back to save the phalanx."
    },
    {
      "id": "synaspismos",
      "name": "Synaspismós",
      "short": "Pike phalanxes lock shields to receive a charge",
      "armies": [
        "alexander"
      ],
      "limit": 1,
      "text": "Play at the start of a round. Until the end of the round, units with the Makedonikḗ Aspís gain +1 Armor while they have a Hold Action Token, as a Shield does, but they cannot Charge or Run.",
      "flavor": "Shoulder to shoulder, shield touching shield, the pikes waited."
    },
    {
      "id": "ten-thousand-crossbows",
      "name": "Ten Thousand Crossbows",
      "short": "Crossbows ignore Braced Shot and gain +1 Sunder",
      "armies": [
        "qin"
      ],
      "limit": 1,
      "text": "Play at the start of the Activation Phase. Until the end of the round, friendly units ignore Braced Shot, and the Sunder value of their Braced Shot weapons is increased by 1.",
      "flavor": "When the drums beat, the front rank loosed, knelt and spanned again while the next rank shot over them."
    },
    {
      "id": "groups-of-five",
      "name": "Groups of Five",
      "short": "Ongoing: +1 to Break Tests near other units, until one flees",
      "armies": [
        "qin"
      ],
      "limit": 1,
      "text": "Ongoing. Friendly non-Mercenary units gain +1 to Break Tests while within 6” of another friendly non-Mercenary unit. Discard this card when a friendly unit gains a Flee Action Token.",
      "flavor": "Under the laws of Lord Shang, five men answered for one another. If one ran, all were punished."
    },
    {
      "id": "ranks-of-merit",
      "name": "Ranks of Merit",
      "short": "Units in Melees you win remove a Break Token",
      "armies": [
        "qin"
      ],
      "limit": 1,
      "text": "Play at the start of the Combat Phase. Each friendly unit in a Melee you win this phase removes 1 Break Token.",
      "flavor": "In Qin, rank was not born but earned, one grade for every victory."
    },
    {
      "id": "heads-for-rank",
      "name": "Heads for Rank",
      "short": "Melees you win drain extra Army Morale",
      "armies": [
        "qin"
      ],
      "limit": 1,
      "text": "Play at the start of the Combat Phase. For each Melee you win this phase, the opponent loses additional Army Morale equal to the highest base Training among your units in that Melee.",
      "flavor": "A Qin soldier was paid by the head, and his enemies knew it."
    },
    {
      "id": "changping",
      "name": "Changping",
      "short": "Encircled enemies test at -1 and cannot be Rallied",
      "armies": [
        "qin"
      ],
      "limit": 1,
      "text": "Play at the start of the Combat Phase. Until the end of the Morale Phase, enemy units in base contact with 2 or more friendly units take Break Tests at -1 and cannot be Rallied. Contact is checked at each Break Test or Rally.",
      "flavor": "Bai Qi let the army of Zhao advance, then closed the road behind it. It starved for forty-six days before it surrendered."
    },
    {
      "id": "the-straight-road",
      "name": "The Straight Road",
      "short": "Terrain: a road that speeds movement and ignores rough ground",
      "armies": [
        "qin"
      ],
      "limit": 1,
      "text": "Terrain. Before deployment, place a road 4” wide and 24” long, with one short end flush against your board edge, running straight toward the opposite board edge. A unit with at least half of its tray (or, for an Open Order unit, at least half of its models) on the road for its whole move may, at the end of a Standard Move, Run or Charge, move up to 2” more along the road (a Charge may reach a Destination up to 2” farther). This extra move is never doubled. The unit ignores Difficult Terrain while on the road, along with the effects of the Major Terrain and any terrain that follows the rules for a Major Terrain type (such as Flooded Field). Any unit may use the road.",
      "flavor": "The First Emperor's roads ran straight through hills and valleys, and every axle in the empire was cut to the same width."
    },
    {
      "id": "phocian-wall",
      "name": "Phocian Wall",
      "short": "Obstacle: a wall that shelters from shooting",
      "armies": [
        "greek"
      ],
      "limit": 1,
      "text": "Obstacle, Wall. Before deployment, place a wall up to 8” long and ½” wide in your deployment zone. It does not block lines of fire. Shooting attacks that pass over it treat the target as in at least Cover.",
      "flavor": "Behind the old wall of the Phocians, three hundred hold the pass."
    },
    {
      "id": "running-stele",
      "name": "The Running Stele",
      "short": "Infantry move faster for a round",
      "armies": [
        "kush"
      ],
      "limit": 1,
      "text": "Play at the start of a round. Until the end of the round, friendly Warrior, Light Warrior and Skirmishing Warrior units gain +1 Move.",
      "flavor": "The king's soldiers ran by night across the desert, from Memphis to the Faiyum and back again before the dawn."
    },
    {
      "id": "purification-before-amun",
      "name": "Purification Before Amun",
      "short": "Pass Fear Tests and ignore Terrify for a round",
      "armies": [
        "kush"
      ],
      "limit": 1,
      "text": "Play at the start of a round. Until the end of the round, friendly units automatically pass Fear Tests and gain no Break Tokens from Terrify, either from the Terrify special rule or from a Charge by a much larger unit.",
      "flavor": "At Thebes the army washed in the river, put on clean linen, and bowed before Amun before marching north."
    },
    {
      "id": "ta-seti",
      "name": "Ta-Seti",
      "short": "Aimed shots gain +1 Accuracy and +1 Strength",
      "armies": [
        "kush"
      ],
      "limit": 1,
      "text": "Play at the start of a round. Until the end of the round, friendly units that use Aim gain an additional +1 Accuracy and +1 Strength with their Shooting attacks.",
      "flavor": "In the Land of the Bow, a man was taught to put his arrow through an enemy's eye."
    },
    {
      "id": "bow-of-the-kushite-king",
      "name": "Bow of the Kushite King",
      "short": "Pḏtyw shoot back at an enemy that shoots",
      "armies": [
        "kush"
      ],
      "limit": 1,
      "text": "Play after an enemy unit resolves a Shooting attack against a friendly unit. Up to 2 friendly Pḏtyw units of your choice within 12” of that friendly unit that are not Locked in Combat and have a line of fire to the attacker may each immediately make a Shooting attack against it with its first ranged weapon at -2 Accuracy, ignoring its own Action Token. This does not change their Action Tokens.",
      "flavor": "Tell your king: when his men draw a bow like this one as easily as I do, then let him march on Kush."
    },
    {
      "id": "horses-of-piye",
      "name": "The Horses of Piye",
      "short": "Kushite horsemen and chariots steady themselves",
      "armies": [
        "kush"
      ],
      "limit": 1,
      "text": "Play at the start of a round. Each friendly Wrrywt and Ssmtyw unit removes 1 Break Token. Until the end of the round, these units may attempt to Rally themselves even at Half Strength or Mass Casualties.",
      "flavor": "Piye walked into the stables of the fallen and wept that the horses had been left to hunger."
    },
    {
      "id": "amun-my-father",
      "name": "Amun, My Father",
      "short": "Inspiring reaches every unit within 12”; Commander range doubled",
      "armies": [
        "egypt"
      ],
      "limit": 1,
      "text": "Play at the start of a round. Until the end of the round, each friendly unit with Inspiring gives +1 Accuracy to every friendly unit within 12” of it instead of one, and your Commander's range for granting Special Moves is doubled (12”, or 36” with a Standard Bearer).",
      "flavor": "Alone among his enemies at Kadesh, Ramesses called on his father Amun, and charged."
    },
    {
      "id": "aruna-road",
      "name": "The Aruna Road",
      "short": "Up to 2 non-Mercenary Warrior units gain Scout",
      "armies": [
        "egypt"
      ],
      "limit": 1,
      "text": "Play during deployment, before Byes are counted. Up to 2 friendly Warrior, Light Warrior or Skirmishing Warrior units without the Mercenary rule gain the Scout special rule.",
      "flavor": "Thutmose took the narrow road through the hills, and his army came down before Megiddo where no one expected it."
    },
    {
      "id": "shoot-in-ranks",
      "name": "Shoot in Ranks",
      "short": "Volley ignores its -1 Accuracy for a round",
      "armies": [
        "egypt"
      ],
      "limit": 1,
      "text": "Until the end of the round, friendly units using Volley ignore its -1 Accuracy.",
      "flavor": "Company by company, the bowmen loosed as one."
    },
    {
      "id": "trampling-the-nine-bows",
      "name": "Snapping the Nine Bows",
      "short": "Chariots +1 Strength against shaken or fleeing enemies",
      "armies": [
        "egypt"
      ],
      "limit": 1,
      "text": "Until the end of the round, friendly Chariot units gain +1 Strength with all their attacks, Shooting and Melee, against enemy units that have at least 1 Break Token or a Flee Action Token.",
      "flavor": "Pharaoh breaks the bows of the Nine Bows, the enemies of Egypt."
    },
    {
      "id": "trumpets-of-the-divisions",
      "name": "Trumpets of the Divisions",
      "short": "Musicians Special Move 2”, even on Hold",
      "armies": [
        "egypt"
      ],
      "limit": 1,
      "text": "Until the end of the round, friendly units with a Musician may make their Special Move even while they have a Hold Action Token, and may move up to 2” instead of up to 1”. A unit that does so while Holding keeps its Hold Action Token. Chariots and Elephants still only move directly forward or backwards.",
      "flavor": "The trumpets of the divisions of Amun, Ra and Ptah sound across the field."
    },
    {
      "id": "melammu-of-assur",
      "name": "Melammu of Aššur",
      "short": "Your melee weapons gain Melee Suppression for a round",
      "armies": [
        "assyria"
      ],
      "limit": 1,
      "text": "Play at the start of a round. Until the end of the round, the melee weapons of every friendly unit without the Mercenary rule gain Melee Suppression. Units whose weapons already have it cause 1 additional Army Morale loss from each Melee Hit.",
      "flavor": "The terrible radiance of Aššur went before the king, and his enemies fled before it."
    },
    {
      "id": "treaties-of-esarhaddon",
      "name": "Treaties of Esarhaddon",
      "short": "2 mercenaries: Arabs, Scythians or Greeks",
      "armies": [
        "assyria"
      ],
      "limit": 1,
      "mercs": 2,
      "mercUnits": [
        "nabatean-skirmishers",
        "scythian-archers",
        "greek-hoplites"
      ],
      "text": "Your army may include 2 units from the Supplemental Mercenaries list, chosen from Arabian Camel Riders, Scythian Archers and Greek Hoplites.",
      "note": "If you take a mercenary unit through this card, this card must be one of the 3 cards in your hand.",
      "flavor": "Sworn by oath before the gods: Scythian kings, Arab chiefs and Greek adventurers fight under the banner of Aššur."
    },
    {
      "id": "sweeping-flood",
      "name": "Sweeping Flood",
      "short": "Spearhead reaches 24” and adds +1 Strength on the Charge",
      "armies": [
        "assyria"
      ],
      "limit": 1,
      "text": "Play at the start of a round. Until the end of the round, your Mugerri Šarri Retinue's Spearhead affects units within 24” instead of 12”, and units that gain its bonus Move also gain +1 Strength on the Charge.",
      "flavor": "Like the Deluge I swept over them, and heaped their corpses like grain."
    },
    {
      "id": "archers-of-assur",
      "name": "Archers of Aššur",
      "short": "+1 Accuracy shooting around a planted Pavise",
      "armies": [
        "assyria"
      ],
      "limit": 1,
      "text": "Until the end of the round, friendly units with a planted Pavise, and any friendly units within 6” of them, gain +1 Accuracy with their Shooting attacks.",
      "flavor": "Behind a wall of reed shields, the bowmen of the king loosed their arrows like rain."
    },
    {
      "id": "words-of-the-rab-shaqe",
      "name": "The Words of the Rab-šāqê",
      "short": "An enemy unit near your Commander gains 3 Break Tokens",
      "armies": [
        "assyria"
      ],
      "limit": 1,
      "text": "Play at the start of a round. Choose an enemy unit within 12” of your Commander's unit. It gains 3 Break Tokens.",
      "flavor": "Do not let your king deceive you, for he will not be able to deliver you out of my hand."
    },
    {
      "id": "visa",
      "name": "Forest Poison",
      "short": "Āṭavika poison their weapons",
      "armies": [
        "mauryan"
      ],
      "limit": 1,
      "text": "Choose up to 2 friendly Āṭavika units. Until the end of the round, they attack at -1 Strength, and each point of Damage they cause (each unsaved wound) gives the target 1 Break Token.",
      "flavor": "At Harmatelia even a scratch from an Indian blade killed, and the wounded died in agony."
    },
    {
      "id": "kutayuddha",
      "name": "Spies of Kautilya",
      "short": "Spies reveal a card from the enemy's hand",
      "armies": [
        "mauryan"
      ],
      "limit": 1,
      "text": "Your opponent reveals 1 card at random from their Command hand that they have not played.",
      "flavor": "The king's spies went everywhere in disguise, as monks, merchants and beggars."
    },
    {
      "id": "vyuha",
      "name": "The Serpent Array",
      "short": "Swap two units of the same type after deployment",
      "armies": [
        "mauryan"
      ],
      "limit": 1,
      "text": "Play after deployment, before the first round. Swap the positions of two friendly units of the same unit type. Light Warriors count as either Warriors or Skirmishing Warriors, and Light Cavalry count as either Cavalry or Skirmishing Cavalry. Closed Order units keep their facing.",
      "flavor": "The staff, the snake, the circle and the scattered line: each array had its place."
    },
    {
      "id": "caturanga",
      "name": "The Four Arms",
      "short": "+2 Initiative with all four arms on the field",
      "armies": [
        "mauryan"
      ],
      "limit": 1,
      "text": "This round, add +2 to your Initiative roll if you have on the battlefield at least one Warrior, Light Warrior or Skirmishing Warrior unit, one Cavalry, Light Cavalry or Skirmishing Cavalry unit, one Chariot unit and one Elephant unit.",
      "flavor": "Foot, horse, chariot and elephant: the four limbs of the royal army."
    },
    {
      "id": "breaking-the-ranks",
      "name": "Elephants of the Hydaspes",
      "short": "A charging elephant breaks the enemy's formation",
      "armies": [
        "mauryan"
      ],
      "limit": 1,
      "text": "Play when a friendly Elephant unit's Charge makes contact with an enemy Closed Order unit. Until the end of the round, that unit loses Phalanx, Shieldwall and Pavise, its weapons lose Reach, and it makes no Collision Hits.",
      "flavor": "At the Hydaspes the elephants drove into the phalanx, and wherever they turned, the ranks came apart."
    },
    {
      "armies": [
        "carthage"
      ],
      "limit": 1,
      "id": "ksp-qrthdst",
      "name": "Carthaginian Silver",
      "short": "3 mercenaries from the Carthage pool",
      "mercs": 3,
      "mercUnits": [
        "balearic-slingers",
        "iberian-shock-troops",
        "galatian-warriors",
        "numidian-javelineers",
        "greek-hoplites"
      ],
      "text": "Your army may include 3 units from the Supplemental Mercenaries list, chosen from Balearic Slingers, Iberian Shock Troops, Galatian Warriors, Numidian Javelineers and Greek Hoplites. Units taken this way have the Mercenary rule.",
      "note": "If you take a mercenary unit through this card, this card must be one of the 3 cards in your hand.",
      "flavor": "Carthage seldom spent its own citizens. Its silver bought the wars instead, and other nations bled for it."
    },
    {
      "armies": [
        "carthage"
      ],
      "limit": 1,
      "id": "brq",
      "name": "Barcid Lightning",
      "short": "+1 Initiative per friendly unit with a Hold token",
      "text": "Play at the end of the Orders Phase, before the Initiative roll. This round, add +1 to your Initiative roll for each friendly unit with a Hold Action Token, up to +3.",
      "flavor": "Lightning, the Barcids called themselves, and Hannibal struck before his enemies knew the storm had come."
    },
    {
      "armies": [
        "carthage"
      ],
      "limit": 1,
      "id": "ndr",
      "name": "Paid in Full",
      "short": "Mercenaries hold through Mass Panic for a round",
      "text": "Play at the start of a round. Until the end of the round, friendly units with the Mercenary rule do not automatically fail Break Tests during Mass Panic, and any friendly unit may Rally them.",
      "flavor": "Before the Ticinus, Hannibal swore to give his soldiers land, citizenship and silver, and sealed the vow with a sacrifice."
    },
    {
      "armies": [
        "carthage"
      ],
      "limit": 1,
      "id": "magos-ambush",
      "name": "Mago’s Ambush",
      "short": "Obstacle: Dense Brush, and a light unit ambushes from it",
      "text": "Obstacle, Flammable. Before deployment, place a 6” × 6” patch of Dense Brush in the neutral zone, outside every deployment zone. It is impassable and blocks all lines of fire that pass over it. One friendly Light Warrior, Skirmishing Warrior, Light Cavalry or Skirmishing Cavalry unit gains Ambush, and may be deployed within 3” of the Dense Brush instead of within 12” of an enemy unit.",
      "flavor": "At the Trebia, Mago's men lay in the overgrown streambed until the Romans had marched past them."
    },
    {
      "armies": [
        "carthage"
      ],
      "limit": 1,
      "id": "the-crescent",
      "name": "The Crescent",
      "short": "Enemies Locked on two faces lose Hold and gain a Break Token",
      "text": "Play at the start of the Combat Phase. Each enemy unit Locked in Combat on two or more of its faces loses its Hold Action Token and gains a Break Token.",
      "flavor": "At Cannae the center bowed back, the wings closed in, and the Roman army found itself surrounded."
    },
    {
      "armies": [
        "carthage"
      ],
      "limit": 1,
      "id": "trasimene-fog",
      "name": "Trasimene Fog",
      "short": "Weather: nothing targets or Charges beyond 12”",
      "text": "Weather. Play during the End of the Round Phase of a round in which you had the Initiative. During the next round, units cannot target or declare a Charge against units more than 12” away, and the ranges of all Special Character abilities, such as a Commander's, are halved.",
      "flavor": "Mist rose from the lake, and the Roman column marched blind into the hills where Hannibal waited."
    },
    {
      "armies": [
        "carthage"
      ],
      "limit": 1,
      "id": "alpm",
      "name": "Fire Oxen",
      "short": "Burning oxen break up the enemy line",
      "text": "Flammable. Before deployment, place 3 ox markers (25 × 50mm) in your deployment zone. Once per game, at the start of any Activation Phase, set their horns alight: each ox moves up to 12” in a straight line in a direction you choose, until it touches a unit or impassable terrain. If it touches an enemy unit, that unit takes a Fear Test; if it fails, it loses its Hold Action Token, gains a Break Token, and cannot declare a Charge this round. If an ox touches a Flammable Obstacle, the Obstacle burns as with Fire Brands. The ox is then removed. An ox that touches a friendly unit, or travels 12”, is removed without effect. Oxen are not units: they cannot be targeted or charged, do not generate or lose Army Morale, and take no Order Tokens.",
      "flavor": "Torches tied to the horns of two thousand oxen lit up the hillside, and the Roman guard left the pass to chase them."
    },
    {
      "id": "essedon",
      "name": "Essedon",
      "short": "British chariots drop a warband close and loose javelins",
      "armies": [
        "barbarians"
      ],
      "limit": 1,
      "text": "Celtic army only: cannot be played if your army includes any Germanic unit. Play in the Reserves Phase, when a Celtic Warrior, Light Warrior or Skirmishing Warrior unit is deployed from Reserve. Instead of making its standard move, place the unit wholly within 9” of the board edge it arrives from and within your own half of the battlefield. Then select an enemy unit within 6” of it: that unit takes bonus attacks equal to half the number of models in the arriving unit, rounded up, at Accuracy 5 and Strength 5. These attacks cannot be modified. The arriving unit cannot Charge this round.",
      "flavor": "The chariots sweep along the line, loose their spears, and leave the warriors at the enemy's throat."
    },
    {
      "id": "teutoburg",
      "name": "Teutoburg",
      "short": "A Germanic unit ambushes from a new patch of forest",
      "armies": [
        "barbarians"
      ],
      "limit": 1,
      "text": "Germanic army only: cannot be played if your army includes any Celtic unit. Play during deployment, before Byes are counted. Place a 6” × 6” patch of Dense Brush (Obstacle, Flammable; impassable, blocks lines of fire) outside every deployment zone. One Germanic Warrior, Light Warrior or Skirmishing Warrior unit gains Ambush, and must be deployed touching that Dense Brush.",
      "flavor": "In the rain and the trees, three legions marched into a trap."
    },
    {
      "id": "barditus",
      "name": "Barditus",
      "short": "War chant: 4+ boosts charges, 1–3 weakens Break Tests",
      "armies": [
        "barbarians"
      ],
      "limit": 1,
      "text": "Play at the start of the Activation Phase. Requires a Germanic unit with a Musician or Army Musician on the battlefield. Roll 1d6. On a 4+, friendly units gain +1 Strength on melee attacks made on a Charge this round. On a 1–3, friendly units suffer -1 to Break Tests this round.",
      "flavor": "They roar into the hollow of their shields, and read the battle's fate in the echo."
    },
    {
      "id": "druidic-curse",
      "name": "Druidic Curse",
      "short": "Enemies test one by one until one fails and cannot Charge",
      "armies": [
        "barbarians"
      ],
      "limit": 1,
      "text": "Play at the start of the Activation Phase. Pick a friendly Celtic unit. One at a time, in the order you choose, pick an enemy unit within 12” of it that has not yet been picked; it takes a Fear Test at -2. The first unit to fail cannot Charge this round, and the card ends. If every unit passes, the card has no effect.",
      "flavor": "On the shore of Mona the druids raised their hands to heaven, and the legions stood frozen."
    },
    {
      "id": "wagon-laager",
      "name": "Wagon Laager",
      "short": "Obstacle: wagon fort steadies nearby units",
      "armies": [
        "barbarians"
      ],
      "limit": 1,
      "text": "Obstacle, Flammable. Play during deployment, before Byes are counted. Place an 8” × 3” wagon fort wholly within your deployment zone. It is impassable and blocks all lines of fire that pass over it. Friendly units within 12” of it gain +1 to Break Tests and Fear Tests. If the wagon fort is destroyed, your army loses 10% of its Starting Army Morale, rounded up.",
      "flavor": "From the wagons, the women of the tribe cried out to their men to stand."
    },
    {
      "id": "wall-of-shields",
      "name": "Wall of Shields",
      "short": "Warriors gain Shieldwall for a round",
      "armies": [
        "barbarians"
      ],
      "limit": 2,
      "text": "Play at the start of the Activation Phase. Until the end of the round, all friendly Warrior units, and Light Warrior units in Closed Order, gain Shieldwall.",
      "flavor": "Shield locked against shield, the whole host stood as one wall."
    }
  ]
};
