// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/Pausable.sol";

contract CacaoTrace is Pausable {
    enum Statut { Recolte, Fermente, Seche, EnTransit, Livre, Exporte }

    struct Lot {
        uint256 id;
        string origine;
        uint256 poidsKg;
        Statut statut;
        address detenteur;
        uint256 majLe;
        bytes32 certificat; // Ajout TD 2 (Question 1)
    }

    address public immutable regulateur;
    mapping(address => bool) public acteursAgrees;
    mapping(uint256 => Lot) private _lots;
    uint256 public totalLots;

    event ActeurAgree(address indexed acteur, bool agree);
    event LotCree(uint256 indexed id, address indexed par, string origine, uint256 poidsKg);
    event StatutChange(uint256 indexed id, Statut ancien, Statut nouveau);
    event LotTransfere(uint256 indexed id, address indexed de, address indexed vers);
    event LotCertifie(uint256 indexed id, bytes32 empreinte);

    error NonAgree(address qui);
    error NonDetenteur(uint256 id, address qui);
    error LotInconnu(uint256 id);
    error TransitionInvalide(Statut de, Statut vers);

    modifier seulementRegulateur() {
        if (msg.sender != regulateur) revert NonAgree(msg.sender);
        _;
    }

    modifier seulementAgree() {
        if (!acteursAgrees[msg.sender]) revert NonAgree(msg.sender);
        _;
    }

    modifier seulementDetenteur(uint256 id) {
        if (_lots[id].id == 0) revert LotInconnu(id);
        if (_lots[id].detenteur != msg.sender) revert NonDetenteur(id, msg.sender);
        _;
    }

    constructor() {
        regulateur = msg.sender;
        acteursAgrees[msg.sender] = true;
    }

    // Ajout TD 2 (Question 3) : mise en pause en cas d'incident
    function pause() external seulementRegulateur {
        _pause();
    }

    function unpause() external seulementRegulateur {
        _unpause();
    }

    function agreer(address acteur, bool agree) external seulementRegulateur whenNotPaused {
        acteursAgrees[acteur] = agree;
        emit ActeurAgree(acteur, agree);
    }

    function creerLot(string calldata origine, uint256 poidsKg)
        external
        seulementAgree
        whenNotPaused
        returns (uint256 id)
    {
        require(poidsKg > 0, "Poids nul");
        id = ++totalLots;
        _lots[id] = Lot(id, origine, poidsKg, Statut.Recolte, msg.sender, block.timestamp, bytes32(0));
        emit LotCree(id, msg.sender, origine, poidsKg);
    }

    function avancerStatut(uint256 id, Statut nouveau) external seulementDetenteur(id) whenNotPaused {
        Statut ancien = _lots[id].statut;
        if (uint8(nouveau) != uint8(ancien) + 1) revert TransitionInvalide(ancien, nouveau);
        _lots[id].statut = nouveau;
        _lots[id].majLe = block.timestamp;
        emit StatutChange(id, ancien, nouveau);
    }

    function transferer(uint256 id, address vers) external seulementDetenteur(id) whenNotPaused {
        if (!acteursAgrees[vers]) revert NonAgree(vers);
        _lots[id].detenteur = vers;
        _lots[id].majLe = block.timestamp;
        emit LotTransfere(id, msg.sender, vers);
    }

    // Ajout TD 2 (Question 1) : certification réservée au régulateur
    function certifier(uint256 id, bytes32 empreinte) external seulementRegulateur whenNotPaused {
        if (_lots[id].id == 0) revert LotInconnu(id);
        _lots[id].certificat = empreinte;
        _lots[id].majLe = block.timestamp;
        emit LotCertifie(id, empreinte);
    }

    function lot(uint256 id) external view returns (Lot memory) {
        if (_lots[id].id == 0) revert LotInconnu(id);
        return _lots[id];
    }

    // Ajout TD 2 (Question 2) : liste des identifiants détenus par une adresse
    function lotsDe(address detenteur) external view returns (uint256[] memory) {
        uint256 compteur = 0;
        for (uint256 i = 1; i <= totalLots; i++) {
            if (_lots[i].detenteur == detenteur) {
                compteur++;
            }
        }
        uint256[] memory resultat = new uint256[](compteur);
        uint256 index = 0;
        for (uint256 i = 1; i <= totalLots; i++) {
            if (_lots[i].detenteur == detenteur) {
                resultat[index++] = i;
            }
        }
        return resultat;
    }
}
