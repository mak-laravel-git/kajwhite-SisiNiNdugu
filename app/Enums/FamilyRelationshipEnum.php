<?php

namespace App\Enums;

enum FamilyRelationshipEnum: string
{
    case SPOUSE = 'spouse';
    case FATHER = 'father';
    case MOTHER = 'mother';
    case CHILD = 'child';
    case BROTHER = 'brother';
    case SISTER = 'sister';
}
